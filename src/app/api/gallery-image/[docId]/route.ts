import { NextRequest, NextResponse } from 'next/server';

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'studio-293583498-5253a';

/**
 * Serves marketing gallery images (including data:image/... base64 uploads stored in
 * Firestore `platform_marketing_gallery/{docId}`) as real HTTPS image responses so
 * Gmail, Outlook, Apple Mail, and mobile email clients render them reliably.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ docId: string }> }
) {
  try {
    const { docId } = await context.params;
    const cleanId = (docId || '').replace(/\.(jpg|jpeg|png|webp|gif)$/i, '').trim();
    if (!cleanId) {
      return new NextResponse('Missing image ID', { status: 400 });
    }

    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      PROJECT_ID
    )}/databases/(default)/documents/platform_marketing_gallery/${encodeURIComponent(cleanId)}`;

    const res = await fetch(firestoreUrl, { next: { revalidate: 3600 } });
    if (!res.ok) {
      return new NextResponse('Image not found', { status: 404 });
    }

    const docJson = await res.json();
    const rawUrl: string | undefined = docJson?.fields?.url?.stringValue;
    if (!rawUrl) {
      return new NextResponse('No image URL on document', { status: 404 });
    }

    if (rawUrl.startsWith('data:image/')) {
      const match = rawUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
      if (!match) {
        return new NextResponse('Invalid data URL format', { status: 422 });
      }
      const mimeType = match[1];
      const base64Data = match[2];
      const buffer = Buffer.from(base64Data, 'base64');

      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Length': String(buffer.length),
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    if (rawUrl.startsWith('https://') || rawUrl.startsWith('http://')) {
      return NextResponse.redirect(rawUrl, 302);
    }

    return new NextResponse('Unsupported image source', { status: 422 });
  } catch (err) {
    console.error('Error serving gallery image:', err);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
