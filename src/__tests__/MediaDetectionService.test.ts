import { MediaDetectionService } from '@/services/MediaDetectionService';
import { APP_CONFIG } from '@/constants/config';

describe('MediaDetectionService', () => {
  test('rejects invalid URLs gracefully', async () => {
    const res = await MediaDetectionService.inspectUrl('not valid');
    expect(res.isAuthorized).toBe(false);
    expect(res.formats).toHaveLength(0);
    expect(res.restrictionReason).toBeTruthy();
  });

  test('retrieves YouTube metadata & thumbnail option while respecting stream restrictions', async () => {
    (APP_CONFIG as { YOUTUBE_API_KEY: string }).YOUTUBE_API_KEY = 'test-youtube-key';
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            snippet: {
              title: 'Peaceful Nature 4K',
              channelTitle: 'Nature World',
              thumbnails: { high: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' } },
            },
            contentDetails: { duration: 'PT12M34S' },
          },
        ],
      }),
    } as Response);

    const res = await MediaDetectionService.inspectUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(res.title).toBe('Peaceful Nature 4K');
    expect(res.sourceName).toBe('Nature World • YouTube');
    expect(res.durationSeconds).toBe(754);
    expect(res.formats.some((f) => f.format === 'JPG')).toBe(true);
    expect(res.restrictionReason).toContain('YouTube');
  });

  test('passes a selected yt-dlp format to the mobile queue as a server stream URL', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({
      title: 'Sample', formats: [{ id: '18', format: 'MP4', quality: '360p', mediaType: 'video' }],
    }) });
    const result = await MediaDetectionService.inspectUrl('https://youtu.be/dQw4w9WgXcQ');
    expect(result.formats[0]).toMatchObject({ quality: '360p', url: expect.stringMatching(/\/media\/file\/youtube\/dQw4w9WgXcQ\/18$/) });
  });

  test('filters out blob: and data: URLs from WebView payload while keeping direct HTTP media', () => {
    const results = MediaDetectionService.buildFromWebViewPayload({
      pageUrl: 'https://example.com/media',
      pageTitle: 'Sample Media',
      mediaUrls: [
        { url: 'blob:https://example.com/1234', tag: 'video' },
        { url: 'data:video/mp4;base64,AAAA', tag: 'video' },
        { url: 'https://cdn.example.com/sample.mp4', tag: 'video', mimeType: 'video/mp4' },
      ],
    });

    expect(results).toHaveLength(1);
    expect(results[0].isAuthorized).toBe(true);
    expect(results[0].formats).toHaveLength(1);
    expect(results[0].formats[0].url).toBe('https://cdn.example.com/sample.mp4');
  });
});
