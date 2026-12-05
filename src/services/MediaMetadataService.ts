import * as VideoThumbnails from 'expo-video-thumbnails';
import { fetch } from 'expo/fetch';
import { getExtensionFromUrl, getFilenameFromUrl, getMediaTypeFromMimeOrExt } from '@/utils/formatters';
import { MediaType } from '@/types';

export interface RemoteMediaMetadata {
  url: string;
  fileName: string;
  mimeType: string;
  contentLength: number;
  supportsRange: boolean;
  mediaType: MediaType;
  extension: string;
  downloadable: boolean;
  reason?: string;
}

function parseContentDispositionFilename(header: string | null): string | null {
  if (!header) return null;
  const utf8Match = header.match(/filename\*=UTF-8''([^;\n]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }
  const quotedMatch = header.match(/filename="?([^";\n]+)"?/i);
  return quotedMatch?.[1]?.trim() || null;
}

export class MediaMetadataService {
  static async probeRemoteUrl(url: string): Promise<RemoteMediaMetadata> {
    let response: Response;
    try {
      response = await fetch(url, { method: 'HEAD' });
      if (response.status === 405 || response.status === 403) {
        // Fallback to a 1-byte Range GET if HEAD is blocked
        response = await fetch(url, {
          method: 'GET',
          headers: { Range: 'bytes=0-0' },
        });
      }
    } catch (err) {
      return {
        url,
        fileName: getFilenameFromUrl(url),
        mimeType: '',
        contentLength: 0,
        supportsRange: false,
        mediaType: 'other',
        extension: getExtensionFromUrl(url),
        downloadable: false,
        reason: err instanceof Error ? err.message : 'Network error while checking URL.',
      };
    }

    if (!response.ok && response.status !== 206) {
      return {
        url,
        fileName: getFilenameFromUrl(url),
        mimeType: '',
        contentLength: 0,
        supportsRange: false,
        mediaType: 'other',
        extension: getExtensionFromUrl(url),
        downloadable: false,
        reason: `Server responded with HTTP ${response.status}.`,
      };
    }

    const mimeType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const contentDisposition = response.headers.get('content-disposition');
    const acceptRanges = (response.headers.get('accept-ranges') || '').toLowerCase();
    const contentRange = response.headers.get('content-range');

    let contentLength = Number(response.headers.get('content-length') || 0);
    if (contentRange) {
      const totalMatch = contentRange.match(/\/(\d+)$/);
      if (totalMatch?.[1]) {
        contentLength = Number(totalMatch[1]);
      }
    }

    const supportsRange = acceptRanges.includes('bytes') || response.status === 206;
    const urlExt = getExtensionFromUrl(url);
    const mimeExt = mimeType.includes('/') ? mimeType.split('/')[1].replace('jpeg', 'jpg') : '';
    const extension = urlExt || mimeExt || 'bin';
    const mediaType = getMediaTypeFromMimeOrExt(mimeType, extension);
    const headerName = parseContentDispositionFilename(contentDisposition);
    const fileName = headerName || getFilenameFromUrl(url, extension);

    // Reject HTML pages from direct file download
    if (mimeType === 'text/html' || mimeType === 'application/xhtml+xml') {
      return {
        url,
        fileName,
        mimeType,
        contentLength: 0,
        supportsRange: false,
        mediaType: 'other',
        extension: 'html',
        downloadable: false,
        reason: 'This URL points to a webpage (HTML), not a direct media file. Open it in the Built-in Browser to detect embedded media.',
      };
    }

    return {
      url,
      fileName,
      mimeType,
      contentLength: Number.isFinite(contentLength) ? contentLength : 0,
      supportsRange,
      mediaType,
      extension,
      downloadable: true,
    };
  }

  static async generateVideoThumbnail(videoUri: string): Promise<string | undefined> {
    try {
      const result = await VideoThumbnails.getThumbnailAsync(videoUri, {
        time: 1500,
        quality: 0.7,
      });
      return result.uri;
    } catch {
      return undefined;
    }
  }
}
