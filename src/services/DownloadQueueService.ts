import { DownloadTask, MediaFormatOption, MediaItem } from '@/types';
import { useDownloadStore } from '@/store/useDownloadStore';
import { useMediaStore } from '@/store/useMediaStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useAppStore } from '@/store/useAppStore';
import { generateId } from '@/utils/id';
import { sanitizeFilename } from '@/utils/formatters';
import { DownloadService } from './DownloadService';
import { FileStorageService } from './FileStorageService';
import { MediaMetadataService } from './MediaMetadataService';

class QueueManager {
  private wifiConnected = false;
  private activeControllers = new Map<string, AbortController>();
  private pausedIds = new Set<string>();
  private cancelledIds = new Set<string>();

  async enqueue(params: {
    option: MediaFormatOption;
    title: string;
    thumbnailUrl?: string;
  }): Promise<DownloadTask> {
    const ext = params.option.format.toLowerCase();
    const baseName = sanitizeFilename(params.title);
    const hasExt = baseName.toLowerCase().endsWith(`.${ext}`);
    const fileName = hasExt ? baseName : `${baseName}.${ext}`;
    const targetFile = FileStorageService.getUniqueFile(fileName);

    targetFile.create(); // Reserve the filename before yielding to another enqueue.
    const task: DownloadTask = {
      id: generateId('dl'),
      sourceUrl: params.option.url,
      fileName: targetFile.name,
      filePath: targetFile.uri,
      fileType: params.option.mediaType,
      format: params.option.format.toUpperCase(),
      quality: params.option.quality,
      mimeType: params.option.mimeType,
      thumbnailUri: params.thumbnailUrl,
      fileSize: params.option.fileSize ?? 0,
      downloadedSize: 0,
      speedBytesPerSec: 0,
      status: 'queued',
      supportsRange: false,
      createdAt: Date.now(),
    };

    try {
      await useDownloadStore.getState().upsertTask(task);
    } catch (error) {
      FileStorageService.deleteFile(targetFile.uri);
      throw error;
    }
    this.processQueue();
    return task;
  }

  updateNetwork(wifiConnected: boolean): void {
    this.wifiConnected = wifiConnected;
    this.processQueue();
  }

  processQueue(): void {
    if (useSettingsStore.getState().settings.wifiOnlyDownloads && !this.wifiConnected) {
      for (const id of this.activeControllers.keys()) void this.pause(id);
      return;
    }
    const maxConcurrent = useSettingsStore.getState().settings.maxConcurrentDownloads || 3;
    const tasks = useDownloadStore.getState().tasks;

    if (this.activeControllers.size >= maxConcurrent) return;

    const queued = tasks
      .filter((t) => t.status === 'queued')
      .sort((a, b) => a.createdAt - b.createdAt);

    for (const task of queued) {
      if (this.activeControllers.size >= maxConcurrent) break;
      if (this.activeControllers.has(task.id)) continue;
      const controller = new AbortController();
      this.activeControllers.set(task.id, controller);
      void this.startTask(task, controller).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Could not save download state.';
        useDownloadStore.getState().updateTaskProgress(task.id, { status: 'failed', errorMessage: message });
        useAppStore.getState().showToast(message, 'error');
      }).finally(() => {
        this.activeControllers.delete(task.id);
        this.pausedIds.delete(task.id);
        this.cancelledIds.delete(task.id);
        this.processQueue();
      });
    }
  }

  private async startTask(task: DownloadTask, controller: AbortController): Promise<void> {
    const runningTask: DownloadTask = {
      ...task,
      status: 'downloading',
      errorMessage: undefined,
    };
    await useDownloadStore.getState().upsertTask(runningTask);

    const { promise } = DownloadService.startDownload(runningTask, (update) => {
      useDownloadStore.getState().updateTaskProgress(task.id, {
        downloadedSize: update.downloadedSize,
        fileSize: update.fileSize,
        speedBytesPerSec: update.speedBytesPerSec,
        supportsRange: update.supportsRange,
      });
    }, controller);

    const result = await promise;

    const latest = useDownloadStore.getState().tasks.find((t) => t.id === task.id) || runningTask;

    if (this.cancelledIds.has(task.id)) {
      this.cancelledIds.delete(task.id);
      FileStorageService.deleteFile(latest.filePath);
      await useDownloadStore.getState().removeTask(task.id);
      return;
    }

    if (this.pausedIds.has(task.id)) {
      this.pausedIds.delete(task.id);
      const paused: DownloadTask = {
        ...latest,
        status: 'paused',
        speedBytesPerSec: 0,
      };
      await useDownloadStore.getState().upsertTask(paused);
      return;
    }

    if (result.completed) {
      let thumbUri = latest.thumbnailUri;
      if (latest.fileType === 'video' && !thumbUri) {
        thumbUri = await MediaMetadataService.generateVideoThumbnail(latest.filePath);
      }

      const completedTask: DownloadTask = {
        ...latest,
        status: 'completed',
        fileSize: result.fileSize || latest.downloadedSize,
        downloadedSize: result.fileSize || latest.downloadedSize,
        speedBytesPerSec: 0,
        thumbnailUri: thumbUri,
        completedAt: Date.now(),
      };
      await useDownloadStore.getState().upsertTask(completedTask);

      const mediaItem: MediaItem = {
        id: generateId('media'),
        fileName: completedTask.fileName,
        filePath: completedTask.filePath,
        fileType: completedTask.fileType,
        format: completedTask.format,
        fileSize: completedTask.fileSize,
        thumbnailUri: completedTask.thumbnailUri,
        folderName: 'Downloads',
        isFavorite: false,
        createdAt: Date.now(),
      };
      await useMediaStore.getState().upsertMedia(mediaItem);

      await useAppStore.getState().pushNotification({
        title: 'Download Complete',
        message: `${completedTask.fileName} is ready in your Library.`,
        type: 'download_complete',
        relatedId: mediaItem.id,
      });
      useAppStore.getState().showToast(`Downloaded ${completedTask.fileName}`, 'success');
    } else {
      const failedTask: DownloadTask = {
        ...latest,
        status: 'failed',
        speedBytesPerSec: 0,
        errorMessage: result.error || 'Download interrupted.',
      };
      await useDownloadStore.getState().upsertTask(failedTask);
      await useAppStore.getState().pushNotification({
        title: 'Download Failed',
        message: `${failedTask.fileName}: ${failedTask.errorMessage}`,
        type: 'download_failed',
        relatedId: failedTask.id,
      });
    }

  }

  async pause(id: string): Promise<void> {
    const controller = this.activeControllers.get(id);
    if (controller) {
      this.pausedIds.add(id);
      controller.abort();
    } else {
      const task = useDownloadStore.getState().tasks.find((t) => t.id === id);
      if (task && task.status === 'queued') {
        await useDownloadStore.getState().upsertTask({ ...task, status: 'paused', speedBytesPerSec: 0 });
      }
    }
  }

  async resume(id: string): Promise<void> {
    const task = useDownloadStore.getState().tasks.find((t) => t.id === id);
    if (!task || task.status !== 'paused') return;
    await useDownloadStore.getState().upsertTask({
      ...task,
      status: 'queued',
      errorMessage: undefined,
    });
    this.processQueue();
  }

  async retry(id: string): Promise<void> {
    const task = useDownloadStore.getState().tasks.find((t) => t.id === id);
    if (!task || task.status !== 'failed') return;
    await useDownloadStore.getState().upsertTask({
      ...task,
      status: 'queued',
      downloadedSize: task.supportsRange ? task.downloadedSize : 0,
      errorMessage: undefined,
    });
    this.processQueue();
  }

  async cancel(id: string): Promise<void> {
    const controller = this.activeControllers.get(id);
    if (controller) {
      this.cancelledIds.add(id);
      controller.abort();
    } else {
      const task = useDownloadStore.getState().tasks.find((t) => t.id === id);
      if (task && task.status !== 'completed') {
        FileStorageService.deleteFile(task.filePath);
        await useDownloadStore.getState().removeTask(id);
      }
    }
  }
}

export const DownloadQueueService = new QueueManager();
