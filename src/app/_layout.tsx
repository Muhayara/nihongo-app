import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { getDatabase } from '@/db/database';
import { getPreferences } from '@/db/repositories';
import { getGeminiApiKey } from '@/services/gemini-analyzer';
import { useAppStore } from '@/store/use-app-store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const dbReady = useAppStore((s) => s.dbReady);
  const dbError = useAppStore((s) => s.dbError);
  const setDbReady = useAppStore((s) => s.setDbReady);
  const setPreferences = useAppStore((s) => s.setPreferences);
  const setHasGeminiKey = useAppStore((s) => s.setHasGeminiKey);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await getDatabase();
        const [prefs, apiKey] = await Promise.all([
          getPreferences(),
          getGeminiApiKey(),
        ]);
        if (!mounted) return;
        setPreferences(prefs);
        setHasGeminiKey(Boolean(apiKey));
        setDbReady(true, null);
      } catch (err) {
        if (!mounted) return;
        setDbReady(false, err instanceof Error ? err.message : 'Gagal memuat database lokal.');
      } finally {
        SplashScreen.hideAsync();
      }
    })();

    return () => {
      mounted = false;
    };
  }, [setDbReady, setHasGeminiKey, setPreferences]);

  if (!dbReady) {
    return (
      <View
        style={[
          styles.loadingWrap,
          { backgroundColor: colorScheme === 'dark' ? '#020617' : '#F8FAFC' },
        ]}>
        {dbError ? (
          <Text style={styles.errorText}>{dbError}</Text>
        ) : (
          <>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={[styles.loadingText, { color: colorScheme === 'dark' ? '#CBD5E1' : '#334155' }]}>
              Menyiapkan materi Nihongo...
            </Text>
          </>
        )}
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="lesson/[id]" options={{ title: 'Detail Bab' }} />
        <Stack.Screen name="conversation/[id]" options={{ title: 'Percakapan' }} />
        <Stack.Screen name="dissect/[id]" options={{ title: 'Bedah Kalimat' }} />
        <Stack.Screen
          name="analyze"
          options={{ title: 'Bedah Kalimat AI', presentation: 'modal' }}
        />
      </Stack>
    </ThemeProvider>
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
  loadingText: {
    fontSize: 15,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 14,
    color: '#EF4444',
    textAlign: 'center',
  },
});
