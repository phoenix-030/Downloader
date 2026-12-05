import { HistoryEntry } from '@/types';
import { getDatabase } from '../client';

interface HistoryRow {
  id: string;
  page_title: string;
  page_url: string;
  visited_at: number;
}

export const historyRepo = {
  async getAll(limit = 200): Promise<HistoryEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<HistoryRow>(
      'SELECT * FROM browser_history ORDER BY visited_at DESC LIMIT ?',
      [limit]
    );
    return rows.map((r) => ({
      id: r.id,
      pageTitle: r.page_title,
      pageUrl: r.page_url,
      visitedAt: r.visited_at,
    }));
  },

  async add(entry: HistoryEntry): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'INSERT INTO browser_history (id, page_title, page_url, visited_at) VALUES (?, ?, ?, ?)',
      [entry.id, entry.pageTitle, entry.pageUrl, entry.visitedAt]
    );
  },

  async remove(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM browser_history WHERE id = ?', [id]);
  },

  async clearAll(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM browser_history');
  },
};
