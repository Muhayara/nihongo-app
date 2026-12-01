import { SopRole } from '@/types/nihongo';

export interface SopStyleConfig {
  labelId: string;
  labelEn: string;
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
    labelEn: 'Topic / Subject',
    shortLabel: 'S',
    lightBg: 'rgba(47, 79, 122, 0.13)',
    lightText: '#2f4f7a',
    lightBorder: 'rgba(47, 79, 122, 0.42)',
    darkBg: 'rgba(138, 167, 214, 0.16)',
    darkText: '#8aa7d6',
    darkBorder: 'rgba(138, 167, 214, 0.45)',
  },
  OBJECT: {
    labelId: 'Objek',
    labelEn: 'Object',
    shortLabel: 'O',
    lightBg: 'rgba(92, 122, 58, 0.14)',
    lightText: '#4a662c',
    lightBorder: 'rgba(92, 122, 58, 0.45)',
    darkBg: 'rgba(155, 187, 106, 0.16)',
    darkText: '#9bbb6a',
    darkBorder: 'rgba(155, 187, 106, 0.45)',
  },
  ADVERBIAL_TIME: {
    labelId: 'Keterangan Waktu',
    labelEn: 'Time',
    shortLabel: 'W',
    lightBg: 'rgba(168, 131, 52, 0.15)',
    lightText: '#8a681f',
    lightBorder: 'rgba(168, 131, 52, 0.45)',
    darkBg: 'rgba(216, 179, 106, 0.16)',
    darkText: '#d8b36a',
    darkBorder: 'rgba(216, 179, 106, 0.45)',
  },
  ADVERBIAL_PLACE: {
    labelId: 'Keterangan Tempat',
    labelEn: 'Place',
    shortLabel: 'T',
    lightBg: 'rgba(168, 131, 52, 0.12)',
    lightText: '#7a5916',
    lightBorder: 'rgba(168, 131, 52, 0.38)',
    darkBg: 'rgba(216, 179, 106, 0.13)',
    darkText: '#d8b36a',
    darkBorder: 'rgba(216, 179, 106, 0.38)',
  },
  ADVERBIAL_OTHER: {
    labelId: 'Keterangan',
    labelEn: 'Modifier',
    shortLabel: 'K',
    lightBg: 'rgba(74, 68, 59, 0.10)',
    lightText: '#4a443b',
    lightBorder: 'rgba(74, 68, 59, 0.30)',
    darkBg: 'rgba(185, 174, 156, 0.13)',
    darkText: '#b9ae9c',
    darkBorder: 'rgba(185, 174, 156, 0.32)',
  },
  PREDICATE: {
    labelId: 'Predikat',
    labelEn: 'Predicate',
    shortLabel: 'P',
    lightBg: 'rgba(196, 65, 43, 0.13)',
    lightText: '#c4412b',
    lightBorder: 'rgba(196, 65, 43, 0.45)',
    darkBg: 'rgba(224, 87, 60, 0.17)',
    darkText: '#e0573c',
    darkBorder: 'rgba(224, 87, 60, 0.48)',
  },
  CONJUNCTION: {
    labelId: 'Penghubung',
    labelEn: 'Connector',
    shortLabel: 'C',
    lightBg: 'rgba(140, 130, 116, 0.12)',
    lightText: '#4a443b',
    lightBorder: 'rgba(140, 130, 116, 0.35)',
    darkBg: 'rgba(123, 114, 100, 0.18)',
    darkText: '#b9ae9c',
    darkBorder: 'rgba(123, 114, 100, 0.38)',
  },
  SENTENCE_FINAL: {
    labelId: 'Akhir Kalimat',
    labelEn: 'Final',
    shortLabel: 'F',
    lightBg: 'rgba(140, 130, 116, 0.08)',
    lightText: '#8c8274',
    lightBorder: 'rgba(140, 130, 116, 0.25)',
    darkBg: 'rgba(123, 114, 100, 0.14)',
    darkText: '#7b7264',
    darkBorder: 'rgba(123, 114, 100, 0.28)',
  },
};

export function getSopStyle(role: SopRole, isDark: boolean) {
  const cfg = SOP_ROLE_CONFIG[role] ?? SOP_ROLE_CONFIG.SENTENCE_FINAL;
  return {
    labelId: cfg.labelId,
    labelEn: cfg.labelEn,
    shortLabel: cfg.shortLabel,
    bg: isDark ? cfg.darkBg : cfg.lightBg,
    text: isDark ? cfg.darkText : cfg.lightText,
    border: isDark ? cfg.darkBorder : cfg.lightBorder,
  };
}
