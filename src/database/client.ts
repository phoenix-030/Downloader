import * as SQLite from 'expo-sqlite';
import { APP_CONFIG } from '@/constants/config';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

const MIGRATIONS: string[] = [
  `PRAGMA journal_mode = WAL;`,
  `CREATE TABLE IF NOT EXISTS downloads (
    id TEXT PRIMARY KEY NOT NULL,
    source_url TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT NOT NULL,
    format TEXT NOT NULL,
    quality TEXT,
    mime_type TEXT,
    thumbnail_uri TEXT,
    file_size INTEGER NOT NULL DEFAULT 0,
    downloaded_size INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    error_message TEXT,
    supports_range INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    completed_at INTEGER
  );`,
  `CREATE TABLE IF NOT EXISTS media_items (
    id TEXT PRIMARY KEY NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT NOT NULL,
    format TEXT NOT NULL,
    file_size INTEGER NOT NULL DEFAULT 0,
    duration_seconds REAL,
    width INTEGER,
    height INTEGER,
    thumbnail_uri TEXT,
    artist TEXT,
    folder_name TEXT NOT NULL DEFAULT 'Downloads',
    is_favorite INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS bookmarks (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    favicon TEXT,
    created_at INTEGER NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS browser_history (
    id TEXT PRIMARY KEY NOT NULL,
    page_title TEXT NOT NULL,
    page_url TEXT NOT NULL,
    visited_at INTEGER NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS settings (
    id TEXT PRIMARY KEY NOT NULL,
    setting_key TEXT UNIQUE NOT NULL,
    setting_value TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS favorites (
    id TEXT PRIMARY KEY NOT NULL,
    media_id TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0,
    related_id TEXT,
    created_at INTEGER NOT NULL
  );`,
];

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = await SQLite.openDatabaseAsync(APP_CONFIG.DATABASE_NAME);
    try {
      for (const sql of MIGRATIONS) await db.execAsync(sql);
    } catch (error) {
      await db.closeAsync();
      throw error;
    }
    dbInstance = db;
    return db;
  })().finally(() => { initPromise = null; });

  return initPromise;
}
