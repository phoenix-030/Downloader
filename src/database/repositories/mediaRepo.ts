import { MediaItem, MediaType } from '@/types';
import { getDatabase } from '../client';

interface MediaRow {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  format: string;
  file_size: number;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  thumbnail_uri: string | null;
  artist: string | null;
  folder_name: string;
  is_favorite: number;
  created_at: number;
}

function mapRow(row: MediaRow): MediaItem {
  return {
    id: row.id,
    fileName: row.file_name,
    filePath: row.file_path,
    fileType: row.file_type as MediaType,
    format: row.format,
    fileSize: row.file_size,
    durationSeconds: row.duration_seconds ?? undefined,
    width: row.width ?? undefined,
    height: row.height ?? undefined,
    thumbnailUri: row.thumbnail_uri ?? undefined,
    artist: row.artist ?? undefined,
    folderName: row.folder_name,
    isFavorite: row.is_favorite === 1,
    createdAt: row.created_at,
  };
}

export const mediaRepo = {
  async getAll(): Promise<MediaItem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<MediaRow>(
      'SELECT * FROM media_items ORDER BY created_at DESC'
    );
    return rows.map(mapRow);
  },

  async upsert(item: MediaItem): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO media_items (
        id, file_name, file_path, file_type, format, file_size,
        duration_seconds, width, height, thumbnail_uri, artist,
        folder_name, is_favorite, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        file_name = excluded.file_name,
        file_path = excluded.file_path,
        folder_name = excluded.folder_name,
        is_favorite = excluded.is_favorite,
        thumbnail_uri = excluded.thumbnail_uri,
        duration_seconds = excluded.duration_seconds`,
      [
        item.id,
        item.fileName,
        item.filePath,
        item.fileType,
        item.format,
        item.fileSize,
        item.durationSeconds ?? null,
        item.width ?? null,
        item.height ?? null,
        item.thumbnailUri ?? null,
        item.artist ?? null,
        item.folderName,
        item.isFavorite ? 1 : 0,
        item.createdAt,
      ]
    );
  },

  async setFavorite(id: string, isFavorite: boolean): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('UPDATE media_items SET is_favorite = ? WHERE id = ?', [
      isFavorite ? 1 : 0,
      id,
    ]);
    if (isFavorite) {
      await db.runAsync(
        'INSERT OR REPLACE INTO favorites (id, media_id, created_at) VALUES (?, ?, ?)',
        [`fav_${id}`, id, Date.now()]
      );
    } else {
      await db.runAsync('DELETE FROM favorites WHERE media_id = ?', [id]);
    }
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM media_items WHERE id = ?', [id]);
    await db.runAsync('DELETE FROM favorites WHERE media_id = ?', [id]);
  },
};
