import { create } from 'zustand';
import { DownloadTask } from '@/types';
import { downloadsRepo } from '@/database';

interface DownloadState {
  tasks: DownloadTask[];
  loaded: boolean;

  loadDownloads: () => Promise<void>;
  upsertTask: (task: DownloadTask) => Promise<void>;
  updateTaskProgress: (
    id: string,
    patch: Partial<Pick<DownloadTask, 'downloadedSize' | 'fileSize' | 'speedBytesPerSec' | 'status' | 'errorMessage' | 'supportsRange' | 'completedAt'>>
  ) => void;
  removeTask: (id: string) => Promise<void>;
  clearCompleted: () => Promise<void>;
}

export const useDownloadStore = create<DownloadState>((set) => ({
  tasks: [],
  loaded: false,

  loadDownloads: async () => {
    const tasks = await downloadsRepo.getAll();
    // Any task that was actively downloading when app closed becomes paused so user can resume
    const normalized = tasks.map((t) =>
      t.status === 'downloading' || t.status === 'queued'
        ? { ...t, status: 'paused' as const, speedBytesPerSec: 0 }
        : t
    );
    set({ tasks: normalized, loaded: true });
  },

  upsertTask: async (task) => {
    await downloadsRepo.upsert(task);
    set((state) => {
      const exists = state.tasks.some((t) => t.id === task.id);
      return {
        tasks: exists
          ? state.tasks.map((t) => (t.id === task.id ? task : t))
          : [task, ...state.tasks],
      };
    });
  },

  updateTaskProgress: (id, patch) => {
    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  },

  removeTask: async (id) => {
    await downloadsRepo.delete(id);
    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== id),
    }));
  },

  clearCompleted: async () => {
    await downloadsRepo.clearCompleted();
    set((state) => ({
      tasks: state.tasks.filter((t) => t.status !== 'completed'),
    }));
  },
}));
