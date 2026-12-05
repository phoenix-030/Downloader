import { Directory, File, Paths } from 'expo-file-system';
import { APP_CONFIG } from '@/constants/config';
import { sanitizeFilename } from '@/utils/formatters';

export class FileStorageService {
  static getBaseDirectory(): Directory {
    return new Directory(Paths.document, APP_CONFIG.DOWNLOAD_FOLDER_NAME);
  }

  static ensureDownloadDirectory(): Directory {
    const dir = this.getBaseDirectory();
    if (!dir.exists) {
      dir.create({ intermediates: true, idempotent: true });
    }
    return dir;
  }

  static getUniqueFile(fileName: string): File {
    const dir = this.ensureDownloadDirectory();
    const clean = sanitizeFilename(fileName);
    const dotIndex = clean.lastIndexOf('.');
    const base = dotIndex > 0 ? clean.slice(0, dotIndex) : clean;
    const ext = dotIndex > 0 ? clean.slice(dotIndex) : '';

    let candidate = new File(dir, clean);
    let counter = 1;
    while (candidate.exists) {
      candidate = new File(dir, `${base} (${counter})${ext}`);
      counter += 1;
    }
    return candidate;
  }

  static getFileAtPath(filePath: string): File {
    return new File(filePath);
  }

  static deleteFile(filePath: string): boolean {
    try {
      const file = new File(filePath);
      if (file.exists) {
        file.delete();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  static renameFile(filePath: string, newName: string): { success: boolean; newPath?: string; error?: string } {
    try {
      const file = new File(filePath);
      if (!file.exists) {
        return { success: false, error: 'File no longer exists on disk.' };
      }
      const clean = sanitizeFilename(newName);
      const dir = this.ensureDownloadDirectory();
      const target = new File(dir, clean);
      if (target.exists && target.uri !== file.uri) {
        return { success: false, error: 'A file with that name already exists.' };
      }
      file.move(target);
      return { success: true, newPath: target.uri };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unable to rename file.',
      };
    }
  }

  static getAvailableDiskBytes(): number {
    try {
      return Paths.availableDiskSpace ?? 0;
    } catch {
      return 0;
    }
  }

  static getTotalDiskBytes(): number {
    try {
      return Paths.totalDiskSpace ?? 0;
    } catch {
      return 0;
    }
  }
}
