import { create } from 'zustand';

import { UserPreferences } from '@/types/nihongo';

interface AppState extends UserPreferences {
  dbReady: boolean;
  dbError: string | null;
  hasGeminiKey: boolean;
  dataRevision: number;
  setDbReady: (ready: boolean, error?: string | null) => void;
  setHasGeminiKey: (hasKey: boolean) => void;
  setPreferences: (prefs: Partial<UserPreferences>) => void;
  bumpDataRevision: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  dbReady: false,
  dbError: null,
  hasGeminiKey: false,
  dataRevision: 0,
  showFurigana: true,
  showRomaji: false,
  showSopColors: true,
  ttsRate: 1.0,
  setDbReady: (dbReady, dbError = null) => set({ dbReady, dbError }),
  setHasGeminiKey: (hasGeminiKey) => set({ hasGeminiKey }),
  setPreferences: (prefs) => set((state) => ({ ...state, ...prefs })),
  bumpDataRevision: () => set((state) => ({ dataRevision: state.dataRevision + 1 })),
}));
