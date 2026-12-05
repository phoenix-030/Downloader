import { NotificationItem } from '@/types';
import { getDatabase } from '../client';

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  type: string;
  read: number;
  related_id: string | null;
  created_at: number;
}

export const notificationsRepo = {
  async getAll(): Promise<NotificationItem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<NotificationRow>(
      'SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100'
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      message: r.message,
      type: r.type as NotificationItem['type'],
      read: r.read === 1,
      relatedId: r.related_id ?? undefined,
      createdAt: r.created_at,
    }));
  },

  async add(item: NotificationItem): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO notifications (id, title, message, type, read, related_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.title,
        item.message,
        item.type,
        item.read ? 1 : 0,
        item.relatedId ?? null,
        item.createdAt,
      ]
    );
  },

  async markAllRead(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('UPDATE notifications SET read = 1');
  },

  async clearAll(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM notifications');
  },
};
