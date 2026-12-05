import {
  formatBytes,
  formatDuration,
  formatSpeed,
  getMediaTypeFromMimeOrExt,
  sanitizeFilename,
} from '@/utils/formatters';

describe('formatters', () => {
  test('formats byte sizes cleanly', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024 * 1024 * 256)).toBe('256.0 MB');
  });

  test('formats download speeds', () => {
    expect(formatSpeed(0)).toBe('0 KB/s');
    expect(formatSpeed(1024 * 1024 * 5.5)).toBe('5.5 MB/s');
  });

  test('formats durations with and without hours', () => {
    expect(formatDuration(261)).toBe('04:21');
    expect(formatDuration(3665)).toBe('1:01:05');
  });

  test('sanitizes unsafe filename characters', () => {
    expect(sanitizeFilename('my:video/file?.mp4')).toBe('my_video_file_.mp4');
  });

  test('classifies media types accurately', () => {
    expect(getMediaTypeFromMimeOrExt('video/mp4', 'mp4')).toBe('video');
    expect(getMediaTypeFromMimeOrExt('audio/mpeg', 'mp3')).toBe('audio');
    expect(getMediaTypeFromMimeOrExt('image/jpeg', 'jpg')).toBe('image');
    expect(getMediaTypeFromMimeOrExt('application/pdf', 'pdf')).toBe('other');
  });
});
