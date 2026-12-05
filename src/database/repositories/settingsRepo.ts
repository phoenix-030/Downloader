import { AppSettings } from '@/types';
import { getDatabase } from '../client';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  askQualityBeforeDownload: true,
  wifiOnlyDownloads: false,
  maxConcurrentDownloads: 3,
  downloadLocationLabel: 'Internal Storage / UniversalDownloader',
  defaultSearchEngine: 'google',
  desktopMode: false,
  saveHistory: true,
  notificationsEnabled: true,
  onboardingCompleted: false,
};

interface SettingRow {
  setting_key: string;
  setting_value: string;
}

export const settingsRepo = {
  async loadAll(): Promise<AppSettings> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<SettingRow>(
      'SELECT setting_key, setting_value FROM settings'
    );
    const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      try {
        merged[row.setting_key] = JSON.parse(row.setting_value);
      } catch {
        merged[row.setting_key] = row.setting_value;
      }
    }
    return merged as unknown as AppSettings;
  },

  async set<K extends keyof AppSettings>(key: K, value: AppSettings[K]): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO settings (id, setting_key, setting_value)
       VALUES (?, ?, ?)
       ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value`,
      [`setting_${String(key)}`, String(key), JSON.stringify(value)]
    );
  },
};
