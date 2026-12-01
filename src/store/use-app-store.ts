import { create } from 'zustand';

import { PaperThemeMode } from '@/constants/sumi-theme';
import {
  saveSumiPersistedData,
  SumiPersistedData,
  SumiSettings,
} from '@/db/repositories';
import { Lang } from '@/lib/sumi-i18n';
import {
  CardRec,
  dayKey,
  DayStat,
  Grade,
  gradeCard,
  learnCard,
  StreakState,
  touchStreak,
} from '@/srs/fsrs-engine';
import { UserPreferences } from '@/types/nihongo';
import { ItemKey } from '@/types/sumi';

const blankDay = (): DayStat => ({ reviews: 0, correct: 0, learned: 0, written: 0 });

interface AppState extends UserPreferences {
  dbReady: boolean;
  dbError: string | null;
  hasGeminiKey: boolean;
  dataRevision: number;

  // SUMI FSRS & UI State
  cards: Record<string, CardRec>;
  days: Record<string, DayStat>;
  streak: StreakState;
  writing: Record<string, number>;
  sumiSettings: SumiSettings;
  lang: Lang;
  paperTheme: PaperThemeMode;

  setDbReady: (ready: boolean, error?: string | null) => void;
  setHasGeminiKey: (hasKey: boolean) => void;
  setPreferences: (prefs: Partial<UserPreferences>) => void;
  bumpDataRevision: () => void;

  hydrateSumi: (data: SumiPersistedData) => void;
  learnItems: (keys: ItemKey[]) => void;
  answerSumiCard: (key: ItemKey, rating: Grade, correct: boolean) => void;
  logWriting: (char: string) => void;
  updateSumiSettings: (patch: Partial<SumiSettings>) => void;
  setLang: (lang: Lang) => void;
  setPaperTheme: (theme: PaperThemeMode) => void;
  resetSumiProgress: () => void;
}

function persistFromState(state: AppState) {
  void saveSumiPersistedData({
    cards: state.cards,
    days: state.days,
    streak: state.streak,
    writing: state.writing,
    sumiSettings: state.sumiSettings,
    lang: state.lang,
    paperTheme: state.paperTheme,
  });
}

export const useAppStore = create<AppState>((set, get) => ({
  dbReady: false,
  dbError: null,
  hasGeminiKey: false,
  dataRevision: 0,
  showFurigana: true,
  showRomaji: false,
  showSopColors: true,
  ttsRate: 1.0,

  cards: {},
  days: {},
  streak: { current: 0, best: 0, last: null },
  writing: {},
  sumiSettings: {
    dailyNew: 10,
    levels: [5, 4, 3, 2],
    reviewMode: 'typed',
    autoAudio: true,
    batch: 5,
  },
  lang: 'id',
  paperTheme: 'washi',

  setDbReady: (dbReady, dbError = null) => set({ dbReady, dbError }),
  setHasGeminiKey: (hasGeminiKey) => set({ hasGeminiKey }),
  setPreferences: (prefs) => set((state) => ({ ...state, ...prefs })),
  bumpDataRevision: () => set((state) => ({ dataRevision: state.dataRevision + 1 })),

  hydrateSumi: (data) =>
    set({
      cards: data.cards,
      days: data.days,
      streak: data.streak,
      writing: data.writing,
      sumiSettings: data.sumiSettings,
      lang: data.lang,
      paperTheme: data.paperTheme,
    }),

  learnItems: (keys) => {
    set((s) => {
      const now = new Date();
      const cards = { ...s.cards };
      for (const key of keys) {
        cards[key] ??= learnCard(now);
      }
      const today = dayKey(now);
      const day = s.days[today] ?? blankDay();
      return {
        cards,
        days: {
          ...s.days,
          [today]: { ...day, learned: day.learned + keys.length },
        },
        streak: touchStreak(s.streak, now),
      };
    });
    persistFromState(get());
  },

  answerSumiCard: (key, rating, correct) => {
    set((s) => {
      const rec = s.cards[key];
      if (!rec) return s;
      const now = new Date();
      const today = dayKey(now);
      const day = s.days[today] ?? blankDay();
      return {
        cards: { ...s.cards, [key]: gradeCard(rec, rating, now) },
        days: {
          ...s.days,
          [today]: {
            ...day,
            reviews: day.reviews + 1,
            correct: day.correct + (correct ? 1 : 0),
          },
        },
        streak: touchStreak(s.streak, now),
      };
    });
    persistFromState(get());
  },

  logWriting: (char) => {
    set((s) => {
      const now = new Date();
      const today = dayKey(now);
      const day = s.days[today] ?? blankDay();
      return {
        writing: { ...s.writing, [char]: (s.writing[char] ?? 0) + 1 },
        days: { ...s.days, [today]: { ...day, written: day.written + 1 } },
        streak: touchStreak(s.streak, now),
      };
    });
    persistFromState(get());
  },

  updateSumiSettings: (patch) => {
    set((s) => ({ sumiSettings: { ...s.sumiSettings, ...patch } }));
    persistFromState(get());
  },

  setLang: (lang) => {
    set({ lang });
    persistFromState(get());
  },

  setPaperTheme: (paperTheme) => {
    set({ paperTheme });
    persistFromState(get());
  },

  resetSumiProgress: () => {
    set({
      cards: {},
      days: {},
      streak: { current: 0, best: 0, last: null },
      writing: {},
    });
    persistFromState(get());
  },
}));
