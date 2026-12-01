import { KleeOne_400Regular } from '@expo-google-fonts/klee-one/400Regular';
import { KleeOne_600SemiBold } from '@expo-google-fonts/klee-one/600SemiBold';
import { ShipporiMincho_400Regular } from '@expo-google-fonts/shippori-mincho/400Regular';
import { ShipporiMincho_700Bold } from '@expo-google-fonts/shippori-mincho/700Bold';
import { ZenKakuGothicNew_400Regular } from '@expo-google-fonts/zen-kaku-gothic-new/400Regular';
import { ZenKakuGothicNew_500Medium } from '@expo-google-fonts/zen-kaku-gothic-new/500Medium';
import { ZenKakuGothicNew_700Bold } from '@expo-google-fonts/zen-kaku-gothic-new/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SumiFonts } from '@/constants/sumi-theme';
import { getDatabase } from '@/db/database';
import { getPreferences, loadSumiPersistedData } from '@/db/repositories';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { getGeminiApiKey } from '@/services/gemini-analyzer';
import { warmupAudioDb } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { palette, isDark, t } = useSumiTheme();
  const dbReady = useAppStore((s) => s.dbReady);
  const dbError = useAppStore((s) => s.dbError);
  const setDbReady = useAppStore((s) => s.setDbReady);
  const setPreferences = useAppStore((s) => s.setPreferences);
  const setHasGeminiKey = useAppStore((s) => s.setHasGeminiKey);
  const hydrateSumi = useAppStore((s) => s.hydrateSumi);

  const [fontsLoaded] = useFonts({
    ShipporiMincho_400Regular,
    ShipporiMincho_700Bold,
    KleeOne_400Regular,
    KleeOne_600SemiBold,
    ZenKakuGothicNew_400Regular,
    ZenKakuGothicNew_500Medium,
    ZenKakuGothicNew_700Bold,
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await getDatabase();
        const [prefs, sumiData, apiKey] = await Promise.all([
          getPreferences(),
          loadSumiPersistedData(),
          getGeminiApiKey(),
        ]);
        if (!mounted) return;
        setPreferences(prefs);
        hydrateSumi(sumiData);
        setHasGeminiKey(Boolean(apiKey));
        setDbReady(true, null);
        warmupAudioDb();
      } catch (err) {
        if (!mounted) return;
        setDbReady(
          false,
          err instanceof Error ? err.message : 'Gagal memuat database lokal.'
        );
      }
    })();

    return () => {
      mounted = false;
    };
  }, [hydrateSumi, setDbReady, setHasGeminiKey, setPreferences]);

  useEffect(() => {
    if (fontsLoaded && (dbReady || dbError)) {
      SplashScreen.hideAsync();
    }
  }, [dbError, dbReady, fontsLoaded]);

  if (!dbReady || !fontsLoaded) {
    return (
      <View style={[styles.loadingWrap, { backgroundColor: palette.paper }]}>
        {dbError ? (
          <Text style={[styles.errorText, { color: palette.shu }]}>{dbError}</Text>
        ) : (
          <>
            <Text style={[styles.inkKanji, { color: palette.ink }]}>墨</Text>
            <ActivityIndicator size="small" color={palette.shu} />
            <Text style={[styles.loadingText, { color: palette.inkSoft }]}>
              {t.home.loading}
            </Text>
          </>
        )}
      </View>
    );
  }

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: palette.paper,
      card: palette.paper,
      text: palette.ink,
      border: palette.inkLine,
      primary: palette.shu,
    },
  };

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navTheme}>
        <Stack
          screenOptions={{
            headerBackButtonDisplayMode: 'minimal',
            headerStyle: { backgroundColor: palette.paper },
            headerTintColor: palette.ink,
            headerShadowVisible: false,
            headerTitleStyle: {
              fontFamily: SumiFonts.minchoBold,
              color: palette.ink,
            },
            contentStyle: { backgroundColor: palette.paper },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="learn" options={{ title: `学 · ${t.nav.learn}` }} />
          <Stack.Screen name="kana" options={{ title: `仮 · ${t.nav.kana}` }} />
          <Stack.Screen name="stats" options={{ title: `庭 · ${t.nav.stats}` }} />
          <Stack.Screen name="settings" options={{ title: `設 · ${t.nav.settings}` }} />
          <Stack.Screen name="kanji/[char]" options={{ title: '漢字' }} />
          <Stack.Screen name="word/[id]" options={{ title: '語彙' }} />
          <Stack.Screen name="lesson/[id]" options={{ title: t.sentences.title }} />
          <Stack.Screen name="conversation/[id]" options={{ title: '会話' }} />
          <Stack.Screen name="dissect/[id]" options={{ title: '文解析' }} />
          <Stack.Screen
            name="analyze"
            options={{ title: `AI · ${t.sentences.aiCta}`, presentation: 'modal' }}
          />
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  inkKanji: {
    fontSize: 56,
    fontWeight: '700',
  },
  loadingText: {
    fontSize: 14,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
});
