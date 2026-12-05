import { Bookmark } from '@/types';
import { getDatabase } from '../client';

interface BookmarkRow {
  id: string;
  title: string;
  url: string;
  favicon: string | null;
  created_at: number;
}

export const bookmarksRepo = {
  async getAll(): Promise<Bookmark[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<BookmarkRow>(
      'SELECT * FROM bookmarks ORDER BY created_at DESC'
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      url: r.url,
      favicon: r.favicon ?? undefined,
      createdAt: r.created_at,
    }));
  },

  async add(bookmark: Bookmark): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'INSERT OR REPLACE INTO bookmarks (id, title, url, favicon, created_at) VALUES (?, ?, ?, ?, ?)',
      [bookmark.id, bookmark.title, bookmark.url, bookmark.favicon ?? null, bookmark.createdAt]
    );
  },

  async remove(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM bookmarks WHERE id = ?', [id]);
  },

  async removeByUrl(url: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM bookmarks WHERE url = ?', [url]);
  },
};
