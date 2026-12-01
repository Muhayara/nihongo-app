import { useColorScheme } from 'react-native';

import { resolveSumiPalette } from '@/constants/sumi-theme';
import { SUMI_DICTS } from '@/lib/sumi-i18n';
import { useAppStore } from '@/store/use-app-store';

export function useSumiTheme() {
  const systemScheme = useColorScheme();
  const paperTheme = useAppStore((s) => s.paperTheme);
  const lang = useAppStore((s) => s.lang);
  const palette = resolveSumiPalette(paperTheme, systemScheme);
  return {
    palette,
    isDark: palette.isDark,
    lang,
    paperTheme,
    t: SUMI_DICTS[lang],
  };
}
