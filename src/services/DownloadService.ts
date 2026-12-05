import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';
import { DownloadTask } from '@/types';
import { FileStorageService } from './FileStorageService';

export interface DownloadProgressCallback {
  (update: {
    downloadedSize: number;
    fileSize: number;
    speedBytesPerSec: number;
    supportsRange: boolean;
  }): void;
}

export interface ActiveDownloadController {
  abort: () => void;
}

export class DownloadService {
  static startDownload(
    task: DownloadTask,
    onProgress: DownloadProgressCallback,
    abortController = new AbortController()
  ): { controller: ActiveDownloadController; promise: Promise<{ completed: boolean; fileSize: number; error?: string }> } {

    const controller: ActiveDownloadController = {
      abort: () => {
        abortController.abort();
      },
    };

    const promise = (async () => {
      try {
        if (abortController.signal.aborted) throw new Error("Download interrupted.");
        FileStorageService.ensureDownloadDirectory();
        const file = new File(task.filePath);
        let resumeOffset = 0;

        if (file.exists && task.supportsRange) {
          resumeOffset = file.size ?? task.downloadedSize;
        } else {
          if (file.exists) {
            file.delete();
          }
          file.create({ intermediates: true, overwrite: true });
        }

        const headers: Record<string, string> = {};
        if (resumeOffset > 0) {
          headers['Range'] = `bytes=${resumeOffset}-`;
        }

        const response = await fetch(task.sourceUrl, {
          method: 'GET',
          headers,
          signal: abortController.signal,
        });

        if (!response.ok && response.status !== 206) {
          return {
            completed: false,
            fileSize: task.fileSize,
            error: `Server returned HTTP ${response.status}`,
          };
        }

        // If server ignored Range and returned 200, restart from byte 0
        if (resumeOffset > 0 && response.status === 200) {
          resumeOffset = 0;
          if (file.exists) file.delete();
          file.create({ intermediates: true, overwrite: true });
        }

        const acceptRanges = (response.headers.get('accept-ranges') || '').toLowerCase();
        const supportsRange = acceptRanges.includes('bytes') || response.status === 206;
        const range = response.headers.get('content-range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/i);
        if (response.status === 206 && (!range || Number(range[1]) !== resumeOffset ||
            Number(range[2]) < resumeOffset || Number(range[2]) + 1 !== Number(range[3]))) {
          throw new Error('Server returned an incomplete or mismatched byte range.');
        }
        const encoded = response.headers.get('content-encoding');
        const totalSize = range ? Number(range[3]) : encoded && encoded !== 'identity'
          ? 0 : Number(response.headers.get('content-length') || 0);

        // Check available disk space before writing large files
        const freeSpace = FileStorageService.getAvailableDiskBytes();
        if (freeSpace > 0 && totalSize > 0 && totalSize - resumeOffset > freeSpace) {
          return {
            completed: false,
            fileSize: totalSize,
            error: 'Insufficient storage space on device.',
          };
        }

        onProgress({ downloadedSize: resumeOffset, fileSize: totalSize, speedBytesPerSec: 0, supportsRange });
        const reader = response.body?.getReader();
        const handle = file.open();
        let downloaded = resumeOffset;
        let windowBytes = 0;
        let windowStart = Date.now();
        let currentSpeed = 0;

        try {
          if (resumeOffset > 0) {
            handle.offset = resumeOffset;
          }

          if (!reader) {
            const bytes = await response.bytes();
            await handle.writeBytes(bytes);
            downloaded += bytes.byteLength;
          }
          while (reader) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value && value.byteLength > 0) {
              await handle.writeBytes(value);
              downloaded += value.byteLength;
              windowBytes += value.byteLength;

              const now = Date.now();
              const elapsedMs = now - windowStart;
              if (elapsedMs >= 400) {
                currentSpeed = Math.round((windowBytes * 1000) / elapsedMs);
                windowBytes = 0;
                windowStart = now;
                onProgress({
                  downloadedSize: downloaded,
                  fileSize: totalSize,
                  speedBytesPerSec: currentSpeed,
                  supportsRange,
                });
              }
            }
          }
        } finally {
          handle.close();
        }

        if (totalSize > 0 && downloaded !== totalSize) {
          throw new Error('Transfer ended before the full file was received.');
        }
        const finalSize = downloaded;
        onProgress({
          downloadedSize: downloaded,
          fileSize: finalSize,
          speedBytesPerSec: 0,
          supportsRange,
        });

        return { completed: true, fileSize: finalSize };
      } catch (err) {
        if (abortController.signal.aborted) {
          return { completed: false, fileSize: task.fileSize };
        }
        return {
          completed: false,
          fileSize: task.fileSize,
          error: err instanceof Error ? err.message : 'Download failed due to network error.',
        };
      }
    })();

    return { controller, promise };
  }
}
