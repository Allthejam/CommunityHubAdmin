'use server';

export type SyncedYouTubeVideo = {
  youtubeId: string;
  title: string;
  description: string;
  publishedAt: string;
  thumbnailUrl: string;
  watchUrl: string;
  embedUrl: string;
  isShort: boolean;
  channelTitle?: string;
};

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function extractTag(block: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(regex);
  return m ? decodeXmlEntities(m[1].trim()) : '';
}

/**
 * Extracts a YouTube Video ID or Playlist ID from any standard YouTube URL, Short URL, youtu.be link, or bare 11-char ID.
 */
function parseYouTubeUrlInfo(input: string): {
  videoId: string | null;
  playlistId: string | null;
  isShort: boolean;
} {
  const trimmed = (input || '').trim();
  if (!trimmed) return { videoId: null, playlistId: null, isShort: false };

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return { videoId: trimmed, playlistId: null, isShort: false };
  }

  let isShort = /\/shorts\//i.test(trimmed);
  let videoId: string | null = null;
  let playlistId: string | null = null;

  try {
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const u = new URL(withProto);

    if (u.searchParams.get('list')) {
      playlistId = u.searchParams.get('list');
    }

    if (u.hostname.includes('youtu.be')) {
      const seg = u.pathname.split('/').filter(Boolean)[0];
      if (seg && /^[a-zA-Z0-9_-]{11}$/.test(seg)) {
        videoId = seg;
      }
    } else {
      const vParam = u.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        videoId = vParam;
      } else {
        const parts = u.pathname.split('/').filter(Boolean);
        const markerIdx = parts.findIndex((p) =>
          ['shorts', 'embed', 'live', 'v'].includes(p.toLowerCase())
        );
        if (markerIdx !== -1 && parts[markerIdx + 1]) {
          const candidate = parts[markerIdx + 1];
          if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
            videoId = candidate;
            if (parts[markerIdx].toLowerCase() === 'shorts') {
              isShort = true;
            }
          }
        }
      }
    }
  } catch {
    const fallback = trimmed.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
    if (fallback) {
      videoId = fallback[1];
    }
  }

  return { videoId, playlistId, isShort };
}

/**
 * Zero-cost metadata lookup for any pasted YouTube Video, Short, Unlisted Video, or Playlist URL
 * using YouTube's free public oEmbed endpoint (no API key or paid quota needed).
 */
export async function fetchYouTubeVideoMetadataAction(rawUrl: string): Promise<{
  success: boolean;
  error?: string;
  data?: {
    youtubeId: string | null;
    playlistId: string | null;
    title: string;
    authorName: string;
    thumbnailUrl: string;
    watchUrl: string;
    embedUrl: string;
    isShort: boolean;
  };
}> {
  const { videoId, playlistId, isShort } = parseYouTubeUrlInfo(rawUrl);

  if (!videoId && !playlistId) {
    return {
      success: false,
      error:
        'Could not detect a valid YouTube Video, Short, or Playlist ID from that link.',
    };
  }

  const canonicalWatchUrl = videoId
    ? isShort
      ? `https://www.youtube.com/shorts/${videoId}`
      : `https://www.youtube.com/watch?v=${videoId}`
    : `https://www.youtube.com/playlist?list=${playlistId}`;

  const embedUrl = videoId
    ? `https://www.youtube.com/embed/${videoId}`
    : `https://www.youtube.com/embed/videoseries?list=${playlistId}`;

  let title = '';
  let authorName = 'My Community Hub';
  let thumbnailUrl = videoId
    ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
    : '';

  try {
    const oembedTarget = videoId
      ? `https://www.youtube.com/watch?v=${videoId}`
      : canonicalWatchUrl;
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        oembedTarget
      )}&format=json`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; CommunityHubMediaBot/1.0)',
        },
        cache: 'no-store',
      }
    );

    if (res.ok) {
      const json = await res.json();
      if (json?.title) title = String(json.title);
      if (json?.author_name) authorName = String(json.author_name);
      if (json?.thumbnail_url) thumbnailUrl = String(json.thumbnail_url);
    }
  } catch {
    // Graceful fallback if video is private/unlisted and oEmbed declines
  }

  return {
    success: true,
    data: {
      youtubeId: videoId,
      playlistId,
      title: title || (isShort ? 'Community Hub YouTube Short' : 'Community Hub YouTube Video'),
      authorName,
      thumbnailUrl,
      watchUrl: canonicalWatchUrl,
      embedUrl,
      isShort,
    },
  };
}

/**
 * Resolves a YouTube Channel ID (`UC...`) from any `@handle`, channel URL, or `UC...` ID,
 * then fetches YouTube's 100% free public Atom RSS feed (`https://www.youtube.com/feeds/videos.xml?channel_id=...`)
 * so zero YouTube Data API keys or paid Google Cloud quotas are ever consumed.
 */
export async function syncYouTubeChannelFeedAction(channelInput: string): Promise<{
  success: boolean;
  error?: string;
  channelId?: string;
  channelTitle?: string;
  channelUrl?: string;
  subscribeUrl?: string;
  videos?: SyncedYouTubeVideo[];
}> {
  const raw = (channelInput || '').trim();
  if (!raw) {
    return {
      success: false,
      error: 'Enter your YouTube Channel URL, @handle, or Channel ID (UC...).',
    };
  }

  let channelId = '';
  let normalizedPageUrl = raw;

  // Case 1: Direct UC... Channel ID
  const directUcMatch = raw.match(/\b(UC[a-zA-Z0-9_-]{22})\b/);
  if (directUcMatch) {
    channelId = directUcMatch[1];
    normalizedPageUrl = `https://www.youtube.com/channel/${channelId}`;
  } else {
    // Case 2: @handle or youtube.com/@handle or /c/name
    if (raw.startsWith('@')) {
      normalizedPageUrl = `https://www.youtube.com/${raw}`;
    } else if (!/^https?:\/\//i.test(raw)) {
      if (raw.includes('youtube.com')) {
        normalizedPageUrl = `https://${raw}`;
      } else {
        normalizedPageUrl = `https://www.youtube.com/@${raw.replace(/^@/, '')}`;
      }
    }

    try {
      const pageRes = await fetch(normalizedPageUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'en-GB,en;q=0.9',
        },
        cache: 'no-store',
      });

      if (!pageRes.ok) {
        return {
          success: false,
          error: `Could not reach that YouTube channel URL (HTTP ${pageRes.status}). Check your @handle or paste your UC... Channel ID.`,
        };
      }

      const html = await pageRes.text();
      const idPatterns = [
        /"externalId":"(UC[a-zA-Z0-9_-]{22})"/,
        /"channelId":"(UC[a-zA-Z0-9_-]{22})"/,
        /youtube\.com\/feeds\/videos\.xml\?channel_id=(UC[a-zA-Z0-9_-]{22})/,
        /rel="canonical"\s+href="https:\/\/www\.youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})"/,
      ];

      for (const pat of idPatterns) {
        const m = html.match(pat);
        if (m && m[1]) {
          channelId = m[1];
          break;
        }
      }
    } catch (err: any) {
      return {
        success: false,
        error:
          err?.message ||
          'Failed to resolve YouTube Channel ID. Try pasting your https://www.youtube.com/channel/UC... URL directly.',
      };
    }
  }

  if (!channelId) {
    return {
      success: false,
      error:
        'Could not detect the YouTube Channel ID from that address. In YouTube Studio → Customization → Basic Info, copy your Channel URL (or @handle) and try again.',
    };
  }

  // Fetch YouTube's official public RSS/Atom XML feed (£0 API cost!)
  try {
    const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(
      channelId
    )}`;
    const feedRes = await fetch(feedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CommunityHubMediaBot/1.0)',
      },
      cache: 'no-store',
    });

    if (!feedRes.ok) {
      return {
        success: false,
        error: `YouTube RSS feed returned HTTP ${feedRes.status} for channel ${channelId}.`,
      };
    }

    const xml = await feedRes.text();
    const headerPart = xml.split('<entry>')[0] || '';
    const channelTitle =
      extractTag(headerPart, 'title') || 'My Community Hub YouTube Channel';

    const entryBlocks = xml.split('<entry>').slice(1);
    const videos: SyncedYouTubeVideo[] = [];

    for (const rawBlock of entryBlocks) {
      const entry = rawBlock.split('</entry>')[0] || '';
      const youtubeId = extractTag(entry, 'yt:videoId');
      if (!youtubeId) continue;

      const title = extractTag(entry, 'title') || 'Community Hub Video';
      const publishedAt =
        extractTag(entry, 'published') || new Date().toISOString();
      const description = extractTag(entry, 'media:description') || '';

      const linkMatch = entry.match(/<link[^>]+href="([^"]+)"/i);
      const rawLink = linkMatch
        ? decodeXmlEntities(linkMatch[1])
        : `https://www.youtube.com/watch?v=${youtubeId}`;
      const isShort =
        /\/shorts\//i.test(rawLink) || /#shorts\b/i.test(`${title} ${description}`);

      const thumbMatch = entry.match(/<media:thumbnail[^>]+url="([^"]+)"/i);
      const thumbnailUrl = thumbMatch
        ? decodeXmlEntities(thumbMatch[1])
        : `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;

      videos.push({
        youtubeId,
        title,
        description,
        publishedAt,
        thumbnailUrl,
        watchUrl: isShort
          ? `https://www.youtube.com/shorts/${youtubeId}`
          : `https://www.youtube.com/watch?v=${youtubeId}`,
        embedUrl: `https://www.youtube.com/embed/${youtubeId}`,
        isShort,
        channelTitle,
      });
    }

    const cleanChannelUrl = normalizedPageUrl.replace(/\?.*$/, '');
    const subscribeUrl = `${cleanChannelUrl}?sub_confirmation=1`;

    return {
      success: true,
      channelId,
      channelTitle,
      channelUrl: cleanChannelUrl,
      subscribeUrl,
      videos,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Failed reading YouTube public channel feed.',
    };
  }
}
