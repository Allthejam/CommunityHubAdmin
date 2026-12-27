import { NextRequest, NextResponse } from 'next/server';

const PROJECT_ID =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'studio-293583498-5253a';

const ALLOWED_COLLECTIONS = new Set(['audioTours', 'platform_media_hub']);

interface ChunkRecord {
  index: number;
  data: string;
}

async function loadBinaryFromFirestoreRest(
  collectionName: string,
  docId: string
): Promise<{ buffer: Buffer; mimeType: string; fileName: string } | { redirectUrl: string } | null> {
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collectionName}/${encodeURIComponent(
    docId
  )}`;

  const metaRes = await fetch(baseUrl, { cache: 'no-store' });
  if (!metaRes.ok) return null;
  const metaJson = await metaRes.json();
  const fields = metaJson?.fields || {};

  const mimeType =
    fields?.audioMimeType?.stringValue ||
    fields?.fileMimeType?.stringValue ||
    'audio/mpeg';
  const rawTitle =
    fields?.title?.stringValue || docId;
  const safeExt = mimeType.includes('wav')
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
  const fileName = `${rawTitle.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 60) || 'community_hub_media'}.${safeExt}`;

  // 1. Check if inline data URI exists on the parent document
  const inlineUri: string =
    fields?.inlineDataUri?.stringValue || fields?.fileDataUri?.stringValue || '';
  if (inlineUri.startsWith('data:')) {
    const commaIdx = inlineUri.indexOf(',');
    if (commaIdx !== -1) {
      const b64 = inlineUri.slice(commaIdx + 1);
      return { buffer: Buffer.from(b64, 'base64'), mimeType, fileName };
    }
  }

  // 2. Load chunked binary segments from /{collection}/{docId}/chunks
  const allChunks: ChunkRecord[] = [];
  let pageToken = '';

  for (let page = 0; page < 10; page++) {
    const chunksUrl = `${baseUrl}/chunks?pageSize=100${
      pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''
    }`;
    const chunksRes = await fetch(chunksUrl, { cache: 'no-store' });
    if (!chunksRes.ok) break;
    const chunksJson = await chunksRes.json();
    const docs = Array.isArray(chunksJson?.documents) ? chunksJson.documents : [];

    for (const d of docs) {
      const cf = d?.fields || {};
      const idxRaw = cf?.index?.integerValue ?? cf?.index?.doubleValue;
      const b64Data = cf?.data?.stringValue || '';
      const parsedIdx =
        idxRaw !== undefined
          ? Number(idxRaw)
          : Number(String(d?.name || '').split('/').pop() || 0);
      if (b64Data) {
        allChunks.push({ index: Number.isFinite(parsedIdx) ? parsedIdx : 0, data: b64Data });
      }
    }

    if (chunksJson?.nextPageToken) {
      pageToken = chunksJson.nextPageToken;
    } else {
      break;
    }
  }

  if (allChunks.length > 0) {
    allChunks.sort((a, b) => a.index - b.index);
    const buffers = allChunks.map((c) => Buffer.from(c.data, 'base64'));
    return {
      buffer: Buffer.concat(buffers),
      mimeType,
      fileName,
    };
  }

  // 3. Fallback if an external HTTPS URL is stored on audioUrl / mediaUrl (avoid self-redirect loops)
  const externalUrl =
    fields?.directStorageUrl?.stringValue ||
    fields?.audioUrl?.stringValue ||
    fields?.fileUrl?.stringValue ||
    '';
  if (
    externalUrl &&
    externalUrl.startsWith('http') &&
    !externalUrl.includes(`/api/audio-stream/${docId}`)
  ) {
    return { redirectUrl: externalUrl };
  }

  return null;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ tourId: string }> }
) {
  try {
    const resolved = await context.params;
    const cleanId = (resolved.tourId || '').replace(/\.(mp3|wav|m4a|ogg|pdf|png|jpg)$/i, '');
    if (!cleanId) {
      return new NextResponse('Missing media ID', { status: 400 });
    }

    const colParam = request.nextUrl.searchParams.get('col') || 'audioTours';
    const collectionName = ALLOWED_COLLECTIONS.has(colParam) ? colParam : 'audioTours';
    const wantDownload = request.nextUrl.searchParams.get('download') === '1';

    const loaded = await loadBinaryFromFirestoreRest(collectionName, cleanId);
    if (!loaded) {
      return new NextResponse('Audio or media asset not found', { status: 404 });
    }

    if ('redirectUrl' in loaded) {
      return NextResponse.redirect(loaded.redirectUrl, 302);
    }

    const { buffer, mimeType, fileName } = loaded;
    const totalLength = buffer.length;
    const disposition = wantDownload
      ? `attachment; filename="${fileName}"`
      : `inline; filename="${fileName}"`;

    const rangeHeader = request.headers.get('range');
    if (rangeHeader) {
      const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(parseInt(match[2], 10), totalLength - 1) : totalLength - 1;

        if (start >= 0 && start < totalLength && start <= end) {
          const slice = buffer.subarray(start, end + 1);
          return new NextResponse(new Uint8Array(slice), {
            status: 206,
            headers: {
              'Content-Type': mimeType,
              'Content-Range': `bytes ${start}-${end}/${totalLength}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': String(slice.length),
              'Content-Disposition': disposition,
              'Access-Control-Allow-Origin': '*',
              'Cache-Control': 'public, max-age=3600',
            },
          });
        }
      }
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(totalLength),
        'Content-Disposition': disposition,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err: any) {
    console.error('[audio-stream] Failed serving media stream:', err);
    return new NextResponse('Internal streaming error', { status: 500 });
  }
}
