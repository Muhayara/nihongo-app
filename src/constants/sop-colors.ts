import { SopRole } from '@/types/nihongo';

export interface SopStyleConfig {
  labelId: string;
  shortLabel: string;
  lightBg: string;
  lightText: string;
  lightBorder: string;
  darkBg: string;
  darkText: string;
  darkBorder: string;
}

export const SOP_ROLE_CONFIG: Record<SopRole, SopStyleConfig> = {
  TOPIC_SUBJECT: {
    labelId: 'Topik / Subjek',
    shortLabel: 'S',
    lightBg: '#DBEAFE',
    lightText: '#1D4ED8',
    lightBorder: '#93C5FD',
    darkBg: '#1E3A8A',
    darkText: '#93C5FD',
    darkBorder: '#3B82F6',
  },
  OBJECT: {
    labelId: 'Objek',
    shortLabel: 'O',
    lightBg: '#DCFCE7',
    lightText: '#15803D',
    lightBorder: '#86EFAC',
    darkBg: '#14532D',
    darkText: '#86EFAC',
    darkBorder: '#22C55E',
  },
  ADVERBIAL_TIME: {
    labelId: 'Keterangan Waktu',
    shortLabel: 'W',
    lightBg: '#FEF3C7',
    lightText: '#B45309',
    lightBorder: '#FCD34D',
    darkBg: '#78350F',
    darkText: '#FDE68A',
    darkBorder: '#F59E0B',
  },
  ADVERBIAL_PLACE: {
    labelId: 'Keterangan Tempat',
    shortLabel: 'T',
    lightBg: '#FFEDD5',
    lightText: '#C2410C',
    lightBorder: '#FDBA74',
    darkBg: '#7C2D12',
    darkText: '#FED7AA',
    darkBorder: '#F97316',
  },
  ADVERBIAL_OTHER: {
    labelId: 'Keterangan',
    shortLabel: 'K',
    lightBg: '#F3E8FF',
    lightText: '#7E22CE',
    lightBorder: '#D8B4FE',
    darkBg: '#581C87',
    darkText: '#E9D5FF',
    darkBorder: '#A855F7',
  },
  PREDICATE: {
    labelId: 'Predikat',
    shortLabel: 'P',
    lightBg: '#FFE4E6',
    lightText: '#BE123C',
    lightBorder: '#FDA4AF',
    darkBg: '#881337',
    darkText: '#FECDD3',
    darkBorder: '#F43F5E',
  },
  CONJUNCTION: {
    labelId: 'Penghubung',
    shortLabel: 'C',
    lightBg: '#E2E8F0',
    lightText: '#334155',
    lightBorder: '#CBD5E1',
    darkBg: '#334155',
    darkText: '#E2E8F0',
    darkBorder: '#64748B',
  },
  SENTENCE_FINAL: {
    labelId: 'Akhir Kalimat',
    shortLabel: 'F',
    lightBg: '#F1F5F9',
    lightText: '#475569',
    lightBorder: '#CBD5E1',
    darkBg: '#1E293B',
    darkText: '#CBD5E1',
    darkBorder: '#475569',
  },
};

export function getSopStyle(role: SopRole, isDark: boolean) {
  const cfg = SOP_ROLE_CONFIG[role] ?? SOP_ROLE_CONFIG.SENTENCE_FINAL;
  return {
    labelId: cfg.labelId,
    shortLabel: cfg.shortLabel,
    bg: isDark ? cfg.darkBg : cfg.lightBg,
    text: isDark ? cfg.darkText : cfg.lightText,
    border: isDark ? cfg.darkBorder : cfg.lightBorder,
  };
}
