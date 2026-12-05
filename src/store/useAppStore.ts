import { create } from 'zustand';
import { DetectedMedia, NotificationItem, UserProfile } from '@/types';
import { notificationsRepo } from '@/database';
import { generateId } from '@/utils/id';

export interface ToastMessage {
  id: string;
  title: string;
  type: 'success' | 'error' | 'info';
}

interface AppState {
  isHydrated: boolean;
  toast: ToastMessage | null;
  notifications: NotificationItem[];
  user: UserProfile | null;
  pendingDownloadMedia: DetectedMedia | null;

  setHydrated: (value: boolean) => void;
  showToast: (title: string, type?: ToastMessage['type']) => void;
  hideToast: () => void;
  setPendingDownloadMedia: (media: DetectedMedia | null) => void;
  setUser: (user: UserProfile | null) => void;
  loadNotifications: () => Promise<void>;
  pushNotification: (
    item: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>
  ) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  clearNotifications: () => Promise<void>;
}

export const useAppStore = create<AppState>((set) => ({
  isHydrated: false,
  toast: null,
  notifications: [],
  user: null,
  pendingDownloadMedia: null,

  setHydrated: (value) => set({ isHydrated: value }),

  showToast: (title, type = 'info') => {
    const id = generateId('toast');
    set({ toast: { id, title, type } });
    setTimeout(() => {
      set((state) => (state.toast?.id === id ? { toast: null } : state));
    }, 3200);
  },

  hideToast: () => set({ toast: null }),

  setPendingDownloadMedia: (media) => set({ pendingDownloadMedia: media }),

  setUser: (user) => set({ user }),

  loadNotifications: async () => {
    const list = await notificationsRepo.getAll();
    set({ notifications: list });
  },

  pushNotification: async (item) => {
    const notification: NotificationItem = {
      ...item,
      id: generateId('notif'),
      read: false,
      createdAt: Date.now(),
    };
    await notificationsRepo.add(notification);
    set((state) => ({
      notifications: [notification, ...state.notifications],
    }));
  },

  markAllNotificationsRead: async () => {
    await notificationsRepo.markAllRead();
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    }));
  },

  clearNotifications: async () => {
    await notificationsRepo.clearAll();
    set({ notifications: [] });
  },
}));
