import { DownloadQueueService } from '@/services/DownloadQueueService';
import { DownloadService } from '@/services/DownloadService';
import { FileStorageService } from '@/services/FileStorageService';
import { useDownloadStore } from '@/store/useDownloadStore';
import { useSettingsStore } from '@/store/useSettingsStore';

jest.mock('@/database', () => ({
  DEFAULT_SETTINGS: { maxConcurrentDownloads: 1, wifiOnlyDownloads: true },
  downloadsRepo: { upsert: jest.fn(), delete: jest.fn() },
  notificationsRepo: { add: jest.fn() },
}));
jest.mock('@/services/FileStorageService');
jest.mock('@/services/DownloadService');

test('reserves filenames while waiting for Wi-Fi and admits only one active transfer', async () => {
  const reserved = new Set<string>();
  jest.mocked(FileStorageService.getUniqueFile).mockImplementation((name) => {
    const uri = reserved.has(name) ? 'copy-' + name : name;
    const file = { name: uri, uri, create: () => { reserved.add(uri); } };
    return file as unknown as ReturnType<typeof FileStorageService.getUniqueFile>;
  });
  jest.mocked(DownloadService.startDownload).mockImplementation((_task, _progress, controller) => ({
    controller: { abort: () => controller?.abort() },
    promise: new Promise(resolve => controller?.signal.addEventListener('abort', () =>
      resolve({ completed: false, fileSize: 0 }))),
  }));
  const params = { title: 'song', option: {
    id: 'a', quality: 'original', label: 'MP3', format: 'mp3', mediaType: 'audio' as const,
    url: 'https://example.com/song.mp3',
  } };
  const tasks = await Promise.all([DownloadQueueService.enqueue(params), DownloadQueueService.enqueue(params)]);
  expect(tasks[0].filePath).not.toBe(tasks[1].filePath);
  expect(DownloadService.startDownload).not.toHaveBeenCalled();
  DownloadQueueService.updateNetwork(true);
  DownloadQueueService.processQueue();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(DownloadService.startDownload).toHaveBeenCalledTimes(1);
  DownloadQueueService.updateNetwork(false);
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(useDownloadStore.getState().tasks.map(t => t.status).sort()).toEqual(['paused', 'queued']);
  expect(useSettingsStore.getState().settings.wifiOnlyDownloads).toBe(true);
});
