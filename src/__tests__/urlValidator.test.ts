import {
  extractDomain,
  isDirectMediaUrl,
  resolveBrowserInput,
  validateHttpUrl,
} from '@/utils/urlValidator';

describe('urlValidator', () => {
  test('validates valid HTTP and HTTPS URLs', () => {
    expect(validateHttpUrl('https://example.com/video.mp4')).toEqual({
      valid: true,
      url: 'https://example.com/video.mp4',
    });
    expect(validateHttpUrl('example.com/audio.mp3')).toEqual({
      valid: true,
      url: 'https://example.com/audio.mp3',
    });
  });

  test('rejects empty or invalid URLs', () => {
    expect(validateHttpUrl('').valid).toBe(false);
    expect(validateHttpUrl('not a url').valid).toBe(false);
    expect(validateHttpUrl('ftp://example.com/file.zip').valid).toBe(false);
  });

  test('detects direct media URLs by extension', () => {
    expect(isDirectMediaUrl('https://cdn.example.com/movie.mp4')).toBe(true);
    expect(isDirectMediaUrl('https://cdn.example.com/song.mp3?token=123')).toBe(true);
    expect(isDirectMediaUrl('https://cdn.example.com/photo.png')).toBe(true);
    expect(isDirectMediaUrl('https://example.com/article')).toBe(false);
  });

  test('resolves browser input to URL or search query', () => {
    const domainRes = resolveBrowserInput('vimeo.com', 'google');
    expect(domainRes.isSearchQuery).toBe(false);
    expect(domainRes.normalizedUrl).toBe('https://vimeo.com/');

    const searchRes = resolveBrowserInput('nature 4k video', 'duckduckgo');
    expect(searchRes.isSearchQuery).toBe(true);
    expect(searchRes.normalizedUrl).toContain('https://duckduckgo.com/?q=nature');
  });

  test('extracts clean domain', () => {
    expect(extractDomain('https://www.youtube.com/watch?v=123')).toBe('youtube.com');
  });
});
