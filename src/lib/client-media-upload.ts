'use client';

import { getApp, getApps } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import {
  getDownloadURL,
  getStorage,
  ref as storageRef,
  uploadBytes,
} from 'firebase/storage';

const VERIFIED_BUCKET_URL = 'gs://studio-293583498-5253a.firebasestorage.app';
const PUBLIC_MAIN_APP_BASE =
  process.env.NEXT_PUBLIC_MAIN_APP_URL || 'https://www.my-community-hub.co.uk';

// ~650KB base64 chars per Firestore chunk (well under Firestore's 1 MiB document cap)
const CHUNK_BASE64_LENGTH = 660_000;

export type ClientMediaUploadResult = {
  publicUrl: string;
  localPreviewUrl: string;
  mimeType: string;
  byteSize: number;
  storageMode: 'firebase-storage' | 'firestore-chunked';
  chunkCount: number;
};

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const blockSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += blockSize) {
    const sub = bytes.subarray(i, i + blockSize);
    binary += String.fromCharCode.apply(null, Array.from(sub));
  }
  return btoa(binary);
}

export async function clearFirestoreMediaChunks(
  db: Firestore,
  collectionName: 'audioTours' | 'platform_media_hub',
  docId: string
): Promise<void> {
  try {
    const chunksCol = collection(db, collectionName, docId, 'chunks');
    const existing = await getDocs(chunksCol);
    if (!existing.empty) {
      await Promise.all(existing.docs.map((d) => deleteDoc(d.ref)));
    }
  } catch (err) {
    console.warn('[client-media-upload] Non-fatal chunk cleanup notice:', err);
  }
}

/**
 * Uploads an audio file (.mp3, .wav, .m4a, .ogg) or media document (.pdf, .png, .jpg)
 * directly from the authenticated Admin client without touching server-side `initializeAdminApp()`.
 *
 * 1. First attempts direct Firebase Client Storage upload (`gs://studio-293583498-5253a.firebasestorage.app`).
 * 2. If Storage rules or browser CORS reject client upload, seamlessly falls back to chunked
 *    authenticated client Firestore storage (`/{collectionName}/{docId}/chunks/{0000...}`)
 *    served via `/api/audio-stream/{docId}` on both Main App and Admin App.
 */
export async function uploadClientMediaAsset(params: {
  db: Firestore;
  collectionName: 'audioTours' | 'platform_media_hub';
  docId: string;
  file?: File;
  dataUri?: string;
  fallbackMimeType?: string;
  onProgress?: (percent: number, label: string) => void;
}): Promise<ClientMediaUploadResult> {
  const {
    db,
    collectionName,
    docId,
    file,
    dataUri,
    fallbackMimeType = 'audio/mpeg',
    onProgress,
  } = params;

  let mimeType = fallbackMimeType;
  let base64Payload = '';
  let rawBytes: Uint8Array;

  onProgress?.(8, 'Reading media file...');

  if (file) {
    mimeType = file.type || fallbackMimeType;
    const ab = await file.arrayBuffer();
    rawBytes = new Uint8Array(ab);
    base64Payload = arrayBufferToBase64(ab);
  } else if (dataUri && dataUri.startsWith('data:')) {
    const match = dataUri.match(/^data:([^;]+);base64,([\s\S]+)$/);
    if (!match) {
      throw new Error('Invalid media data URI.');
    }
    mimeType = match[1] || fallbackMimeType;
    base64Payload = match[2];
    const binStr = atob(base64Payload);
    rawBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      rawBytes[i] = binStr.charCodeAt(i);
    }
  } else {
    throw new Error('No file or data URI supplied for upload.');
  }

  const ext = mimeType.includes('wav')
    ? 'wav'
    : mimeType.includes('ogg')
    ? 'ogg'
    : mimeType.includes('mp4') || mimeType.includes('m4a')
    ? 'm4a'
    : mimeType.includes('pdf')
    ? 'pdf'
    : mimeType.includes('png')
    ? 'png'
    : mimeType.includes('jpeg') || mimeType.includes('jpg')
    ? 'jpg'
    : 'mp3';

  // 1. Try direct Firebase Client Storage upload first (with fast timeout so UI never hangs)
  if (getApps().length > 0) {
    try {
      onProgress?.(20, 'Attempting direct Cloud Storage upload...');
      const app = getApp();
      const storage = getStorage(app, VERIFIED_BUCKET_URL);
      const objectPath = `${collectionName}/${docId}_${Date.now()}.${ext}`;
      const sRef = storageRef(storage, objectPath);

      const uploadPromise = (async () => {
        const snap = await uploadBytes(sRef, rawBytes, {
          contentType: mimeType,
          cacheControl: 'public, max-age=31536000',
        });
        return getDownloadURL(snap.ref);
      })();

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Storage client upload timeout')), 9000)
      );

      const downloadUrl = await Promise.race([uploadPromise, timeoutPromise]);
      if (downloadUrl) {
        await clearFirestoreMediaChunks(db, collectionName, docId);
        onProgress?.(100, 'Uploaded to Cloud Storage!');
        return {
          publicUrl: downloadUrl,
          localPreviewUrl: downloadUrl,
          mimeType,
          byteSize: rawBytes.byteLength,
          storageMode: 'firebase-storage',
          chunkCount: 0,
        };
      }
    } catch (storageErr) {
      console.info(
        '[client-media-upload] Direct Storage unavailable or restricted, switching automatically to Firestore chunked streaming:',
        storageErr
      );
    }
  }

  // 2. Guaranteed Fallback: Chunked Client Firestore Storage + HTTP Range Stream Endpoint
  onProgress?.(25, 'Preparing high-reliability media stream...');
  await clearFirestoreMediaChunks(db, collectionName, docId);

  const chunks: string[] = [];
  for (let offset = 0; offset < base64Payload.length; offset += CHUNK_BASE64_LENGTH) {
    chunks.push(base64Payload.slice(offset, offset + CHUNK_BASE64_LENGTH));
  }

  for (let idx = 0; idx < chunks.length; idx++) {
    const chunkId = String(idx).padStart(4, '0');
    const chunkDocRef = doc(db, collectionName, docId, 'chunks', chunkId);
    await setDoc(chunkDocRef, {
      index: idx,
      data: chunks[idx],
      updatedAt: Date.now(),
    });
    const pct = Math.min(96, Math.round(30 + ((idx + 1) / chunks.length) * 66));
    onProgress?.(pct, `Uploading media segment ${idx + 1} of ${chunks.length}...`);
  }

  const colQuery =
    collectionName === 'platform_media_hub' ? '?col=platform_media_hub' : '';
  const publicBase = PUBLIC_MAIN_APP_BASE.replace(/\/+$/, '');
  const publicUrl = `${publicBase}/api/audio-stream/${docId}.${ext}${colQuery}`;
  const localPreviewUrl = `/api/audio-stream/${docId}.${ext}${colQuery}`;

  onProgress?.(100, 'Media stream ready!');
  return {
    publicUrl,
    localPreviewUrl,
    mimeType,
    byteSize: rawBytes.byteLength,
    storageMode: 'firestore-chunked',
    chunkCount: chunks.length,
  };
}

/**
 * Resolves the best playable audio URL for the current browser origin:
 * when testing on localhost, chunked stream URLs pointing to `my-community-hub.co.uk/api/audio-stream/...`
 * are played from local `/api/audio-stream/...` immediately so local uploads work before deployment too.
 */
export function resolvePlayableMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (
    typeof window !== 'undefined' &&
    window.location.hostname === 'localhost' &&
    url.includes('/api/audio-stream/')
  ) {
    const idx = url.indexOf('/api/audio-stream/');
    return url.slice(idx);
  }
  return url;
}
