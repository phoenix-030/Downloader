import { APP_CONFIG } from '@/constants/config';

export interface YouTubeVideoDetails {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  durationSeconds?: number;
  viewCount?: number;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) {
        return vParam;
      }

      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length >= 2 && ['shorts', 'embed', 'live'].includes(segments[0])) {
        const candidate = segments[1];
        return /^[a-zA-Z0-9_-]{6,20}$/.test(candidate) ? candidate : null;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function parseIso8601Duration(iso?: string): number | undefined {
  if (!iso) return undefined;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return undefined;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  const total = hours * 3600 + minutes * 60 + seconds;
  return total > 0 ? total : undefined;
}

export class YouTubeMetadataService {
  static async fetchVideoDetails(videoId: string): Promise<YouTubeVideoDetails | null> {
    const apiKey = APP_CONFIG.YOUTUBE_API_KEY;

    if (apiKey) {
      try {
        const endpoint =
          `https://www.googleapis.com/youtube/v3/videos` +
          `?part=snippet,contentDetails,statistics&id=${encodeURIComponent(videoId)}&key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(endpoint);
        if (res.ok) {
          const data = await res.json();
          const item = data?.items?.[0];
          if (item?.snippet) {
            const thumbs = item.snippet.thumbnails || {};
            const thumbnailUrl =
              thumbs.maxres?.url ||
              thumbs.standard?.url ||
              thumbs.high?.url ||
              thumbs.medium?.url ||
              `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

            return {
              videoId,
              title: item.snippet.title || 'YouTube Video',
              channelTitle: item.snippet.channelTitle || 'YouTube',
              thumbnailUrl,
              durationSeconds: parseIso8601Duration(item.contentDetails?.duration),
              viewCount: item.statistics?.viewCount ? Number(item.statistics.viewCount) : undefined,
            };
          }
        }
      } catch {
        // Fall through to oEmbed fallback
      }
    }

    // Public YouTube oEmbed fallback when API key is not configured or offline
    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`;
      const res = await fetch(oembedUrl);
      if (res.ok) {
        const data = await res.json();
        return {
          videoId,
          title: data.title || 'YouTube Video',
          channelTitle: data.author_name || 'YouTube',
          thumbnailUrl: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        };
      }
    } catch {
      // Ignore network failure
    }

    return null;
  }
}
