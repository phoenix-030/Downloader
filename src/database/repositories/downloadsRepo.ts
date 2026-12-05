import { DownloadStatus, DownloadTask, MediaType } from '@/types';
import { getDatabase } from '../client';

interface DownloadRow {
  id: string;
  source_url: string;
  file_name: string;
  file_path: string;
  file_type: string;
  format: string;
  quality: string | null;
  mime_type: string | null;
  thumbnail_uri: string | null;
  file_size: number;
  downloaded_size: number;
  status: string;
  error_message: string | null;
  supports_range: number;
  created_at: number;
  completed_at: number | null;
}

function mapRow(row: DownloadRow): DownloadTask {
  return {
    id: row.id,
    sourceUrl: row.source_url,
    fileName: row.file_name,
    filePath: row.file_path,
    fileType: row.file_type as MediaType,
    format: row.format,
    quality: row.quality ?? undefined,
    mimeType: row.mime_type ?? undefined,
    thumbnailUri: row.thumbnail_uri ?? undefined,
    fileSize: row.file_size,
    downloadedSize: row.downloaded_size,
    speedBytesPerSec: 0,
    status: row.status as DownloadStatus,
    errorMessage: row.error_message ?? undefined,
    supportsRange: row.supports_range === 1,
    createdAt: row.created_at,
    completedAt: row.completed_at ?? undefined,
  };
}

export const downloadsRepo = {
  async getAll(): Promise<DownloadTask[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<DownloadRow>(
      'SELECT * FROM downloads ORDER BY created_at DESC'
    );
    return rows.map(mapRow);
  },

  async upsert(task: DownloadTask): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO downloads (
        id, source_url, file_name, file_path, file_type, format, quality,
        mime_type, thumbnail_uri, file_size, downloaded_size, status,
        error_message, supports_range, created_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        file_name = excluded.file_name,
        file_path = excluded.file_path,
        file_size = excluded.file_size,
        downloaded_size = excluded.downloaded_size,
        status = excluded.status,
        error_message = excluded.error_message,
        supports_range = excluded.supports_range,
        thumbnail_uri = excluded.thumbnail_uri,
        completed_at = excluded.completed_at`,
      [
        task.id,
        task.sourceUrl,
        task.fileName,
        task.filePath,
        task.fileType,
        task.format,
        task.quality ?? null,
        task.mimeType ?? null,
        task.thumbnailUri ?? null,
        task.fileSize,
        task.downloadedSize,
        task.status,
        task.errorMessage ?? null,
        task.supportsRange ? 1 : 0,
        task.createdAt,
        task.completedAt ?? null,
      ]
    );
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM downloads WHERE id = ?', [id]);
  },

  async clearCompleted(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM downloads WHERE status = 'completed'");
  },
};
