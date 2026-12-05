import { Router } from 'express';
import { z } from 'zod';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db/pool';
import { AuthRequest, requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

const bookmarkSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string().url(),
  createdAt: z.number(),
});

const downloadMetaSchema = z.object({
  id: z.string(),
  sourceUrl: z.string().url(),
  fileName: z.string(),
  fileType: z.string(),
  format: z.string(),
  fileSize: z.number(),
  status: z.string(),
  createdAt: z.number(),
  completedAt: z.number().optional(),
});

router.get('/bookmarks', async (req: AuthRequest, res, next) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, title, url, created_at AS createdAt FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC',
      [req.userId]
    );
    res.json({ bookmarks: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/bookmarks', async (req: AuthRequest, res, next) => {
  try {
    const items = z.array(bookmarkSchema).parse(req.body.bookmarks);
    for (const bm of items) {
      await pool.query(
        `INSERT INTO bookmarks (id, user_id, title, url, created_at)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE title = VALUES(title), url = VALUES(url)`,
        [bm.id, req.userId, bm.title, bm.url, bm.createdAt]
      );
    }
    res.json({ synced: items.length });
  } catch (err) {
    next(err);
  }
});

router.get('/downloads', async (req: AuthRequest, res, next) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, source_url AS sourceUrl, file_name AS fileName, file_type AS fileType, format, file_size AS fileSize, status, created_at AS createdAt, completed_at AS completedAt FROM download_metadata WHERE user_id = ? ORDER BY created_at DESC',
      [req.userId]
    );
    res.json({ downloads: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/downloads', async (req: AuthRequest, res, next) => {
  try {
    const items = z.array(downloadMetaSchema).parse(req.body.downloads);
    for (const dl of items) {
      await pool.query(
        `INSERT INTO download_metadata (id, user_id, source_url, file_name, file_type, format, file_size, status, created_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), file_size = VALUES(file_size), completed_at = VALUES(completed_at)`,
        [
          dl.id,
          req.userId,
          dl.sourceUrl,
          dl.fileName,
          dl.fileType,
          dl.format,
          dl.fileSize,
          dl.status,
          dl.createdAt,
          dl.completedAt ?? null,
        ]
      );
    }
    res.json({ synced: items.length });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req: AuthRequest, res, next) => {
  try {
    const settings = z.record(z.unknown()).parse(req.body.settings);
    await pool.query(
      `INSERT INTO user_settings (user_id, settings_json)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE settings_json = VALUES(settings_json)`,
      [req.userId, JSON.stringify(settings)]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
