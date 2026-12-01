export type PaperThemeMode = 'washi' | 'yoru' | 'auto';

export interface SumiPalette {
  isDark: boolean;
  paper: string;
  paper2: string;
  paper3: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  inkLine: string;
  shu: string;
  ai: string;
  matcha: string;
  kin: string;
  grow: [string, string, string, string, string];
  heat: [string, string, string, string, string, string];
}

export const WASHI_PALETTE: SumiPalette = {
  isDark: false,
  paper: '#f3ede1',
  paper2: '#ebe3d3',
  paper3: '#ddd2bd',
  ink: '#1c1a17',
  inkSoft: '#4a443b',
  inkFaint: '#8c8274',
  inkLine: 'rgba(28, 26, 23, 0.12)',
  shu: '#c4412b',
  ai: '#2f4f7a',
  matcha: '#5c7a3a',
  kin: '#a88334',
  grow: ['#8fa96c', '#738f51', '#5a763c', '#43592b', '#2e3e1c'],
  heat: ['#e2d9c6', '#d9876d', '#c66147', '#ad4129', '#8a301e', '#652214'],
};

export const YORU_PALETTE: SumiPalette = {
  isDark: true,
  paper: '#13110e',
  paper2: '#1c1915',
  paper3: '#2c2721',
  ink: '#ece3d2',
  inkSoft: '#b9ae9c',
  inkFaint: '#7b7264',
  inkLine: 'rgba(236, 227, 210, 0.14)',
  shu: '#e0573c',
  ai: '#8aa7d6',
  matcha: '#9bbb6a',
  kin: '#d8b36a',
  grow: ['#4f6435', '#6a8445', '#87a456', '#a6c46f', '#c9e09c'],
  heat: ['#26221c', '#843a28', '#ad482f', '#d25a3c', '#ec8466', '#f6b4a0'],
};

export const SumiFonts = {
  sans: 'ZenKakuGothicNew_400Regular',
  sansMedium: 'ZenKakuGothicNew_500Medium',
  sansBold: 'ZenKakuGothicNew_700Bold',
  mincho: 'ShipporiMincho_400Regular',
  minchoBold: 'ShipporiMincho_700Bold',
  kyokasho: 'KleeOne_400Regular',
  kyokashoBold: 'KleeOne_600SemiBold',
} as const;

export function resolveSumiPalette(
  mode: PaperThemeMode,
  systemScheme: 'light' | 'dark' | null | undefined
): SumiPalette {
  if (mode === 'yoru') return YORU_PALETTE;
  if (mode === 'washi') return WASHI_PALETTE;
  return systemScheme === 'dark' ? YORU_PALETTE : WASHI_PALETTE;
}
