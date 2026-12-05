import {
  extractYouTubeVideoId,
  parseIso8601Duration,
} from '@/services/YouTubeMetadataService';

describe('YouTubeMetadataService', () => {
  test('extracts video ID from standard, short, mobile, and shorts URLs', () => {
    expect(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=10')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://www.youtube.com/shorts/abcDEF12345')).toBe('abcDEF12345');
    expect(extractYouTubeVideoId('https://www.youtube.com/')).toBeNull();
  });

  test('parses ISO 8601 duration strings to seconds', () => {
    expect(parseIso8601Duration('PT12M34S')).toBe(754);
    expect(parseIso8601Duration('PT1H2M3S')).toBe(3723);
    expect(parseIso8601Duration('PT45S')).toBe(45);
    expect(parseIso8601Duration(undefined)).toBeUndefined();
  });
});
