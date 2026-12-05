import { DetectedMedia, MediaFormatOption } from '@/types';
import { extractDomain, isDirectMediaUrl, validateHttpUrl } from '@/utils/urlValidator';
import { getExtensionFromUrl, getFilenameFromUrl, getMediaTypeFromMimeOrExt } from '@/utils/formatters';
import { generateId } from '@/utils/id';
import { MediaMetadataService } from './MediaMetadataService';
import { extractYouTubeVideoId, YouTubeMetadataService } from './YouTubeMetadataService';

import { getVideoSource, inspectVideo } from './YtDlpService';

export interface WebPageExtractedPayload {
  pageUrl: string;
  pageTitle: string;
  ogImage?: string;
  mediaUrls: {
    url: string;
    tag: 'video' | 'audio' | 'image';
    mimeType?: string;
    label?: string;
  }[];
}

export interface MediaProvider {
  id: string;
  name: string;
  canHandle(url: string): boolean;
  resolveFromUrl(url: string): Promise<DetectedMedia>;
}

const RESTRICTED_PLATFORMS: { domain: string; name: string; reason: string }[] = [
  {
    domain: 'youtube.com',
    name: 'YouTube',
    reason:
      'YouTube streams are protected by platform terms and adaptive DRM/signature restrictions. Direct downloading is only permitted for authorized content or direct media URLs.',
  },
  {
    domain: 'youtu.be',
    name: 'YouTube',
    reason:
      'YouTube streams are protected by platform terms and adaptive DRM/signature restrictions. Direct downloading is only permitted for authorized content or direct media URLs.',
  },
  {
    domain: 'instagram.com',
    name: 'Instagram',
    reason:
      'Instagram media requires authorized API access or content-owner permission. Protected endpoints are not scraped.',
  },
  {
    domain: 'tiktok.com',
    name: 'TikTok',
    reason:
      'TikTok videos require authorized creator/platform download permission.',
  },
];

class DirectMediaProvider implements MediaProvider {
  id = 'direct';
  name = 'Direct Media URL';

  canHandle(url: string): boolean {
    return isDirectMediaUrl(url);
  }

  async resolveFromUrl(url: string): Promise<DetectedMedia> {
    const meta = await MediaMetadataService.probeRemoteUrl(url);
    if (!meta.downloadable) {
      return {
        id: generateId('det'),
        pageUrl: url,
        title: meta.fileName,
        sourceName: extractDomain(url),
        formats: [],
        isAuthorized: false,
        restrictionReason: meta.reason || 'This URL cannot be downloaded directly.',
      };
    }

    const option: MediaFormatOption = {
      id: generateId('fmt'),
      label: `${meta.extension.toUpperCase()} (${meta.mediaType})`,
      quality: meta.mediaType === 'video' ? 'Original' : meta.mediaType === 'audio' ? 'Original Audio' : 'Original',
      format: meta.extension.toUpperCase(),
      mediaType: meta.mediaType,
      fileSize: meta.contentLength > 0 ? meta.contentLength : undefined,
      url: meta.url,
      mimeType: meta.mimeType,
    };

    return {
      id: generateId('det'),
      pageUrl: url,
      title: meta.fileName,
      sourceName: extractDomain(url),
      thumbnailUrl: meta.mediaType === 'image' ? url : undefined,
      formats: [option],
      isAuthorized: true,
    };
  }
}

class YouTubeMetadataProvider implements MediaProvider {
  id = 'youtube_data_api';
  name = 'YouTube Data API v3';

  canHandle(url: string): boolean {
    return extractYouTubeVideoId(url) !== null;
  }

  async resolveFromUrl(url: string): Promise<DetectedMedia> {
    const videoId = extractYouTubeVideoId(url);
    if (!videoId) {
      return {
        id: generateId('det'),
        pageUrl: url,
        title: 'YouTube',
        sourceName: 'YouTube',
        formats: [],
        isAuthorized: false,
        restrictionReason: 'Open a specific YouTube video URL to retrieve its details.',
      };
    }

    const details = await YouTubeMetadataService.fetchVideoDetails(videoId);
    const title = details?.title || `YouTube Video (${videoId})`;
    const thumbnailUrl = details?.thumbnailUrl || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    const sourceName = details?.channelTitle ? `${details.channelTitle} • YouTube` : 'YouTube';

    const formats: MediaFormatOption[] = [
      {
        id: generateId('fmt'),
        label: 'Thumbnail (JPG)',
        quality: 'High Res Thumbnail',
        format: 'JPG',
        mediaType: 'image',
        url: thumbnailUrl,
        mimeType: 'image/jpeg',
      },
    ];

    return {
      id: generateId('det'),
      pageUrl: url,
      title,
      sourceName,
      thumbnailUrl,
      durationSeconds: details?.durationSeconds,
      formats,
      isAuthorized: true,
      restrictionReason:
        'Video details retrieved via YouTube Data API v3. Direct video/audio stream downloading is restricted by YouTube Terms of Service; official thumbnail download is available.',
    };
  }
}

class RestrictedPlatformProvider implements MediaProvider {
  id = 'restricted_platform';
  name = 'Platform Compliance';

  canHandle(url: string): boolean {
    const domain = extractDomain(url);
    return RESTRICTED_PLATFORMS.some((p) => domain === p.domain || domain.endsWith(`.${p.domain}`));
  }

  async resolveFromUrl(url: string): Promise<DetectedMedia> {
    const domain = extractDomain(url);
    const match = RESTRICTED_PLATFORMS.find(
      (p) => domain === p.domain || domain.endsWith(`.${p.domain}`)
    );

    return {
      id: generateId('det'),
      pageUrl: url,
      title: `${match?.name || domain} Media`,
      sourceName: match?.name || domain,
      formats: [],
      isAuthorized: false,
      restrictionReason:
        match?.reason ||
        'This platform restricts automated downloads. Only direct, non-DRM, authorized media URLs are supported.',
    };
  }
}

export class MediaDetectionService {
  private static providers: MediaProvider[] = [
    new DirectMediaProvider(),
    new YouTubeMetadataProvider(),
    new RestrictedPlatformProvider(),
  ];

  static registerProvider(provider: MediaProvider): void {
    this.providers.unshift(provider);
  }

  static async inspectUrl(rawUrl: string): Promise<DetectedMedia> {
    const check = validateHttpUrl(rawUrl);
    if (!check.valid || !check.url) {
      return {
        id: generateId('det'),
        pageUrl: rawUrl,
        title: 'Invalid URL',
        sourceName: 'Invalid Input',
        formats: [],
        isAuthorized: false,
        restrictionReason: check.error || 'Please provide a valid HTTP or HTTPS URL.',
      };
    }

    const url = check.url;
    const source = getVideoSource(url);
    if (source) {
      try {
        return await inspectVideo(url, source);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Video lookup failed.';
        if (source.site === 'youtube') {
          const preview = await new YouTubeMetadataProvider().resolveFromUrl(url);
          return { ...preview, restrictionReason: 'YouTube video options unavailable. ' + message + ' Thumbnail available.' };
        }
        return { id: generateId('det'), pageUrl: url, title: 'Vimeo video', sourceName: 'Vimeo',
          formats: [], isAuthorized: false, restrictionReason: message };
      }
    }
    for (const provider of this.providers) {
      if (provider.canHandle(url)) {
        return provider.resolveFromUrl(url);
      }
    }

    // Fallback: probe via HEAD/Range GET to see if it's a direct media stream without extension
    const directFallback = new DirectMediaProvider();
    return directFallback.resolveFromUrl(url);
  }

  static buildFromWebViewPayload(payload: WebPageExtractedPayload): DetectedMedia[] {
    const domain = extractDomain(payload.pageUrl);
    const restricted = RESTRICTED_PLATFORMS.find(
      (p) => domain === p.domain || domain.endsWith(`.${p.domain}`)
    );

    // Filter out blob:, data:, and empty URLs (DRM/MSE streams use blob:)
    const validEntries = payload.mediaUrls.filter((m) => {
      if (!m.url || m.url.startsWith('blob:') || m.url.startsWith('data:')) return false;
      return /^https?:\/\//i.test(m.url);
    });

    if (restricted) {
        return [
          {
            id: generateId('det'),
            pageUrl: payload.pageUrl,
            title: payload.pageTitle || `${restricted.name} Page`,
            sourceName: restricted.name,
            thumbnailUrl: payload.ogImage,
            formats: [],
            isAuthorized: false,
            restrictionReason: restricted.reason,
          },
        ];
    }
    if (validEntries.length === 0) return [];

    const formats: MediaFormatOption[] = [];
    const seen = new Set<string>();

    for (const entry of validEntries) {
      if (seen.has(entry.url)) continue;
      seen.add(entry.url);

      const ext = getExtensionFromUrl(entry.url) || (entry.tag === 'video' ? 'mp4' : entry.tag === 'audio' ? 'mp3' : 'jpg');
      const mediaType = getMediaTypeFromMimeOrExt(entry.mimeType, ext);

      formats.push({
        id: generateId('fmt'),
        label: entry.label || `${ext.toUpperCase()} (${mediaType})`,
        quality: mediaType === 'video' ? 'Source Quality' : mediaType === 'audio' ? 'Original Audio' : 'Image',
        format: ext.toUpperCase(),
        mediaType,
        url: entry.url,
        mimeType: entry.mimeType,
      });
    }

    return [
      {
        id: generateId('det'),
        pageUrl: payload.pageUrl,
        title: payload.pageTitle || getFilenameFromUrl(validEntries[0].url),
        sourceName: domain,
        thumbnailUrl: payload.ogImage,
        formats,
        isAuthorized: true,
      },
    ];
  }
}

export const WEBVIEW_MEDIA_DETECTOR_SCRIPT = `
(function() {
  try {
    var media = [];
    var videos = document.querySelectorAll('video');
    videos.forEach(function(v) {
      if (v.currentSrc) media.push({ url: v.currentSrc, tag: 'video', label: 'HTML5 Video' });
      if (v.src) media.push({ url: v.src, tag: 'video', label: 'HTML5 Video' });
      v.querySelectorAll('source').forEach(function(s) {
        if (s.src) media.push({ url: s.src, tag: 'video', mimeType: s.type || '', label: s.getAttribute('label') || 'Video Source' });
      });
    });
    var audios = document.querySelectorAll('audio');
    audios.forEach(function(a) {
      if (a.currentSrc) media.push({ url: a.currentSrc, tag: 'audio', label: 'HTML5 Audio' });
      if (a.src) media.push({ url: a.src, tag: 'audio', label: 'HTML5 Audio' });
      a.querySelectorAll('source').forEach(function(s) {
        if (s.src) media.push({ url: s.src, tag: 'audio', mimeType: s.type || '', label: 'Audio Source' });
      });
    });
    var ogImageEl = document.querySelector('meta[property="og:image"]');
    var ogImage = ogImageEl ? ogImageEl.getAttribute('content') : undefined;
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'MEDIA_DETECTED',
      payload: {
        pageUrl: window.location.href,
        pageTitle: document.title || window.location.hostname,
        ogImage: ogImage,
        mediaUrls: media
      }
    }));
  } catch (e) {}
  true;
})();
`;
