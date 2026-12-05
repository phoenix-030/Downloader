import { create } from 'zustand';
import { AppSettings } from '@/types';
import { DEFAULT_SETTINGS, settingsRepo } from '@/database';

interface SettingsState {
  settings: AppSettings;
  loaded: boolean;
  loadSettings: () => Promise<void>;
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,

  loadSettings: async () => {
    const loaded = await settingsRepo.loadAll();
    set({ settings: loaded, loaded: true });
  },

  updateSetting: async (key, value) => {
    set((state) => ({
      settings: { ...state.settings, [key]: value },
    }));
    await settingsRepo.set(key, value);
  },
}));
