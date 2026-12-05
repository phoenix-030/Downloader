import { create } from 'zustand';
import { MediaItem } from '@/types';
import { mediaRepo } from '@/database';

export type MediaSortBy = 'date' | 'name' | 'size';

interface MediaState {
  items: MediaItem[];
  viewMode: 'list' | 'grid';
  sortBy: MediaSortBy;
  searchQuery: string;

  loadMedia: () => Promise<void>;
  upsertMedia: (item: MediaItem) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  renameMedia: (id: string, newFileName: string, newFilePath?: string) => Promise<void>;
  moveMediaToFolder: (id: string, folderName: string) => Promise<void>;
  deleteMedia: (id: string) => Promise<void>;
  setViewMode: (mode: 'list' | 'grid') => void;
  setSortBy: (sort: MediaSortBy) => void;
  setSearchQuery: (query: string) => void;
}

export const useMediaStore = create<MediaState>((set, get) => ({
  items: [],
  viewMode: 'list',
  sortBy: 'date',
  searchQuery: '',

  loadMedia: async () => {
    const items = await mediaRepo.getAll();
    set({ items });
  },

  upsertMedia: async (item) => {
    await mediaRepo.upsert(item);
    set((state) => {
      const exists = state.items.some((i) => i.id === item.id);
      return {
        items: exists
          ? state.items.map((i) => (i.id === item.id ? item : i))
          : [item, ...state.items],
      };
    });
  },

  toggleFavorite: async (id) => {
    const current = get().items.find((i) => i.id === id);
    if (!current) return;
    const nextFav = !current.isFavorite;
    await mediaRepo.setFavorite(id, nextFav);
    set((state) => ({
      items: state.items.map((i) => (i.id === id ? { ...i, isFavorite: nextFav } : i)),
    }));
  },

  renameMedia: async (id, newFileName, newFilePath) => {
    const current = get().items.find((i) => i.id === id);
    if (!current) return;
    const updated: MediaItem = {
      ...current,
      fileName: newFileName,
      filePath: newFilePath ?? current.filePath,
    };
    await mediaRepo.upsert(updated);
    set((state) => ({
      items: state.items.map((i) => (i.id === id ? updated : i)),
    }));
  },

  moveMediaToFolder: async (id, folderName) => {
    const current = get().items.find((i) => i.id === id);
    if (!current) return;
    const updated: MediaItem = { ...current, folderName };
    await mediaRepo.upsert(updated);
    set((state) => ({
      items: state.items.map((i) => (i.id === id ? updated : i)),
    }));
  },

  deleteMedia: async (id) => {
    await mediaRepo.delete(id);
    set((state) => ({
      items: state.items.filter((i) => i.id !== id),
    }));
  },

  setViewMode: (viewMode) => set({ viewMode }),
  setSortBy: (sortBy) => set({ sortBy }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
}));
