export interface PlatformShortcut {
  id: string;
  name: string;
  url: string;
  iconBg: string;
  iconName: 'youtube' | 'instagram' | 'facebook' | 'tiktok' | 'x' | 'pinterest' | 'vimeo' | 'more';
  description: string;
}

export const PLATFORM_SHORTCUTS: PlatformShortcut[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    url: 'https://m.youtube.com',
    iconBg: '#CD201F',
    iconName: 'youtube',
    description: 'Browse YouTube',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    url: 'https://www.instagram.com',
    iconBg: '#E1306C',
    iconName: 'instagram',
    description: 'Browse Instagram',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    url: 'https://m.facebook.com',
    iconBg: '#1877F2',
    iconName: 'facebook',
    description: 'Browse Facebook',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    url: 'https://www.tiktok.com',
    iconBg: '#27273F',
    iconName: 'tiktok',
    description: 'Browse TikTok',
  },
  {
    id: 'x',
    name: 'X',
    url: 'https://x.com',
    iconBg: '#27273F',
    iconName: 'x',
    description: 'Browse X',
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    url: 'https://www.pinterest.com',
    iconBg: '#BD081B',
    iconName: 'pinterest',
    description: 'Browse Pinterest',
  },
  {
    id: 'vimeo',
    name: 'Vimeo',
    url: 'https://vimeo.com',
    iconBg: '#137BA6',
    iconName: 'vimeo',
    description: 'Browse Vimeo',
  },
  {
    id: 'more',
    name: 'Explore',
    url: 'https://www.google.com',
    iconBg: '#27273F',
    iconName: 'more',
    description: 'Explore Web',
  },
];

export const SEARCH_ENGINES = {
  google: {
    name: 'Google',
    searchUrl: 'https://www.google.com/search?q=',
    homeUrl: 'https://www.google.com',
  },
  duckduckgo: {
    name: 'DuckDuckGo',
    searchUrl: 'https://duckduckgo.com/?q=',
    homeUrl: 'https://duckduckgo.com',
  },
  bing: {
    name: 'Bing',
    searchUrl: 'https://www.bing.com/search?q=',
    homeUrl: 'https://www.bing.com',
  },
} as const;
