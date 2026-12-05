import { APP_CONFIG } from '@/constants/config';
import type { DetectedMedia, MediaFormatOption } from '@/types';
import { extractYouTubeVideoId } from './YouTubeMetadataService';

export function getVideoSource(url: string) {
  const id = extractYouTubeVideoId(url);
  if (id && /^[\w-]{11}$/.test(id)) return { site: 'youtube', id } as const;
  try {
    const { hostname, pathname } = new URL(url);
    if (!['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(hostname)) return null;
    const match = pathname.match(/^\/(?:video\/)?(\d{1,16})\/?$/);
    if (match) return { site: 'vimeo', id: match[1] } as const;
  } catch { /* Search text has no video identifier. */ }
  return null;
}

export async function inspectVideo(url: string, source: NonNullable<ReturnType<typeof getVideoSource>>): Promise<DetectedMedia> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 50000);
  try {
    const base = APP_CONFIG.API_BASE_URL.replace(/\/$/, '');
    const res = await fetch(base + '/media/formats', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(source), signal: controller.signal,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Video lookup failed.');
    if (!Array.isArray(data.formats) || !data.formats.length) {
      throw new Error('This video has no compatible downloadable formats.');
    }
    const formats = data.formats.map((f: Omit<MediaFormatOption, 'url' | 'label'>) => ({
      ...f, label: f.quality + ' (' + f.format + ')',
      url: base + '/media/file/' + source.site + '/' + source.id + '/' + encodeURIComponent(f.id),
    }));
    return {
      id: source.site + '-' + source.id, pageUrl: url, title: data.title || source.id,
      sourceName: source.site === 'youtube' ? 'YouTube' : 'Vimeo', isAuthorized: true,
      thumbnailUrl: data.thumbnailUrl, durationSeconds: data.durationSeconds, formats,
    };
  } finally {
    clearTimeout(timeout);
  }
}
