export const APP_CONFIG = {
  NAME: 'Universal Downloader',
  VERSION: '1.0.0',
  DATABASE_NAME: 'universal_downloader.db',
  DOWNLOAD_FOLDER_NAME: 'UniversalDownloader',
  DEFAULT_BROWSER_HOME: 'https://www.google.com',
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:4000/api',
  YOUTUBE_API_KEY: process.env.EXPO_PUBLIC_YOUTUBE_API_KEY || '',
  PRIVACY_POLICY_UPDATED: 'December 2026',
} as const;
