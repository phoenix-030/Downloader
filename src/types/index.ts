export type DownloadStatus =
  | 'queued'
  | 'downloading'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type MediaType = 'video' | 'audio' | 'image' | 'other';

export interface MediaFormatOption {
  id: string;
  label: string;
  quality: string;
  format: string;
  mediaType: MediaType;
  fileSize?: number;
  url: string;
  mimeType?: string;
}

export interface DetectedMedia {
  id: string;
  pageUrl: string;
  title: string;
  sourceName: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
  formats: MediaFormatOption[];
  isAuthorized: boolean;
  restrictionReason?: string;
}

export interface DownloadTask {
  id: string;
  sourceUrl: string;
  fileName: string;
  filePath: string;
  fileType: MediaType;
  format: string;
  quality?: string;
  mimeType?: string;
  thumbnailUri?: string;
  fileSize: number;
  downloadedSize: number;
  speedBytesPerSec: number;
  status: DownloadStatus;
  errorMessage?: string;
  supportsRange: boolean;
  createdAt: number;
  completedAt?: number;
}

export interface MediaItem {
  id: string;
  fileName: string;
  filePath: string;
  fileType: MediaType;
  format: string;
  fileSize: number;
  durationSeconds?: number;
  width?: number;
  height?: number;
  thumbnailUri?: string;
  artist?: string;
  folderName: string;
  isFavorite: boolean;
  createdAt: number;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  pageTitle: string;
  pageUrl: string;
  visitedAt: number;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  canGoBack: boolean;
  canGoForward: boolean;
  isLoading: boolean;
  detectedMedia: DetectedMedia[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'download_complete' | 'download_failed' | 'info' | 'conversion_complete';
  read: boolean;
  createdAt: number;
  relatedId?: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  askQualityBeforeDownload: boolean;
  wifiOnlyDownloads: boolean;
  maxConcurrentDownloads: number;
  downloadLocationLabel: string;
  defaultSearchEngine: 'google' | 'duckduckgo' | 'bing';
  desktopMode: boolean;
  saveHistory: boolean;
  notificationsEnabled: boolean;
  onboardingCompleted: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  token?: string;
}
