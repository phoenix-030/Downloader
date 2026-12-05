import { create } from 'zustand';
import { Bookmark, BrowserTab, DetectedMedia, HistoryEntry } from '@/types';
import { APP_CONFIG } from '@/constants/config';
import { bookmarksRepo, historyRepo } from '@/database';
import { generateId } from '@/utils/id';

function createTab(url: string = APP_CONFIG.DEFAULT_BROWSER_HOME, title = 'New Tab'): BrowserTab {
  return {
    id: generateId('tab'),
    title,
    url,
    canGoBack: false,
    canGoForward: false,
    isLoading: false,
    detectedMedia: [],
  };
}

interface BrowserState {
  tabs: BrowserTab[];
  activeTabId: string;
  bookmarks: Bookmark[];
  history: HistoryEntry[];
  findInPageVisible: boolean;
  findInPageQuery: string;

  loadBookmarksAndHistory: () => Promise<void>;
  openNewTab: (url?: string, title?: string) => string;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;
  updateTab: (tabId: string, patch: Partial<BrowserTab>) => void;
  setTabDetectedMedia: (tabId: string, media: DetectedMedia[]) => void;

  toggleBookmark: (title: string, url: string) => Promise<boolean>;
  removeBookmark: (id: string) => Promise<void>;

  recordHistory: (title: string, url: string) => Promise<void>;
  removeHistoryItem: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;

  setFindInPageVisible: (visible: boolean) => void;
  setFindInPageQuery: (query: string) => void;
}

const initialTab = createTab();

export const useBrowserStore = create<BrowserState>((set, get) => ({
  tabs: [initialTab],
  activeTabId: initialTab.id,
  bookmarks: [],
  history: [],
  findInPageVisible: false,
  findInPageQuery: '',

  loadBookmarksAndHistory: async () => {
    const [bookmarks, history] = await Promise.all([
      bookmarksRepo.getAll(),
      historyRepo.getAll(),
    ]);
    set({ bookmarks, history });
  },

  openNewTab: (url, title) => {
    const tab = createTab(url, title || 'New Tab');
    set((state) => ({
      tabs: [...state.tabs, tab],
      activeTabId: tab.id,
    }));
    return tab.id;
  },

  closeTab: (tabId) => {
    set((state) => {
      const remaining = state.tabs.filter((t) => t.id !== tabId);
      if (remaining.length === 0) {
        const fresh = createTab();
        return { tabs: [fresh], activeTabId: fresh.id };
      }
      const nextActive =
        state.activeTabId === tabId ? remaining[remaining.length - 1].id : state.activeTabId;
      return { tabs: remaining, activeTabId: nextActive };
    });
  },

  setActiveTab: (tabId) => set({ activeTabId: tabId }),

  updateTab: (tabId, patch) => {
    set((state) => ({
      tabs: state.tabs.map((t) => (t.id === tabId ? { ...t, ...patch } : t)),
    }));
  },

  setTabDetectedMedia: (tabId, media) => {
    set((state) => ({
      tabs: state.tabs.map((t) => (t.id === tabId ? { ...t, detectedMedia: media } : t)),
    }));
  },

  toggleBookmark: async (title, url) => {
    const existing = get().bookmarks.find((b) => b.url === url);
    if (existing) {
      await bookmarksRepo.remove(existing.id);
      set((state) => ({
        bookmarks: state.bookmarks.filter((b) => b.id !== existing.id),
      }));
      return false;
    }
    const bookmark: Bookmark = {
      id: generateId('bm'),
      title: title || url,
      url,
      createdAt: Date.now(),
    };
    await bookmarksRepo.add(bookmark);
    set((state) => ({
      bookmarks: [bookmark, ...state.bookmarks],
    }));
    return true;
  },

  removeBookmark: async (id) => {
    await bookmarksRepo.remove(id);
    set((state) => ({
      bookmarks: state.bookmarks.filter((b) => b.id !== id),
    }));
  },

  recordHistory: async (title, url) => {
    if (!url || url === 'about:blank') return;
    const latest = get().history[0];
    if (latest && latest.pageUrl === url && Date.now() - latest.visitedAt < 5000) {
      return;
    }
    const entry: HistoryEntry = {
      id: generateId('hist'),
      pageTitle: title || url,
      pageUrl: url,
      visitedAt: Date.now(),
    };
    await historyRepo.add(entry);
    set((state) => ({
      history: [entry, ...state.history].slice(0, 200),
    }));
  },

  removeHistoryItem: async (id) => {
    await historyRepo.remove(id);
    set((state) => ({
      history: state.history.filter((h) => h.id !== id),
    }));
  },

  clearHistory: async () => {
    await historyRepo.clearAll();
    set({ history: [] });
  },

  setFindInPageVisible: (visible) =>
    set({ findInPageVisible: visible, findInPageQuery: visible ? get().findInPageQuery : '' }),

  setFindInPageQuery: (query) => set({ findInPageQuery: query }),
}));
