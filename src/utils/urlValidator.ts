import { SEARCH_ENGINES } from '@/constants/platforms';

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl: string;
  isSearchQuery: boolean;
  reason?: string;
}

const DIRECT_MEDIA_EXTENSIONS = new Set([
  'mp4', 'm4v', 'mov', 'webm', 'mkv', '3gp',
  'mp3', 'm4a', 'aac', 'wav', 'ogg', 'flac', 'opus',
  'jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp',
  'pdf', 'zip', 'apk',
]);

export function validateHttpUrl(input: string): { valid: boolean; url?: string; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a URL.' };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'Only HTTP and HTTPS URLs are supported.' };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { valid: false, error: 'Please enter a valid domain name.' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, error: 'Invalid URL format.' };
  }
}

export function resolveBrowserInput(
  input: string,
  searchEngine: keyof typeof SEARCH_ENGINES = 'google'
): UrlValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: true,
      normalizedUrl: SEARCH_ENGINES[searchEngine].homeUrl,
      isSearchQuery: false,
    };
  }

  const hasProtocol = /^https?:\/\//i.test(trimmed);
  const looksLikeDomain = !trimmed.includes(' ') && /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/.test(trimmed);

  if (hasProtocol || looksLikeDomain) {
    const check = validateHttpUrl(trimmed);
    if (check.valid && check.url) {
      return {
        valid: true,
        normalizedUrl: check.url,
        isSearchQuery: false,
      };
    }
  }

  return {
    valid: true,
    normalizedUrl: `${SEARCH_ENGINES[searchEngine].searchUrl}${encodeURIComponent(trimmed)}`,
    isSearchQuery: true,
  };
}

export function isDirectMediaUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const ext = (parsed.pathname.split('.').pop() || '').toLowerCase();
    return DIRECT_MEDIA_EXTENSIONS.has(ext);
  } catch {
    return false;
  }
}

export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
