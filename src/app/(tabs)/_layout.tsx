import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SumiFonts } from '@/constants/sumi-theme';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { dueKeys } from '@/srs/fsrs-engine';
import { useAppStore } from '@/store/use-app-store';

function KanjiTabIcon({
  kanji,
  focused,
  badge,
}: {
  kanji: string;
  focused: boolean;
  badge?: number;
}) {
  const { palette } = useSumiTheme();
  return (
    <View style={styles.iconWrap}>
      <Text
        style={[
          styles.iconKanji,
          {
            color: focused ? palette.shu : palette.inkFaint,
            fontFamily: focused ? SumiFonts.minchoBold : SumiFonts.mincho,
          },
        ]}>
        {kanji}
      </Text>
      {badge && badge > 0 ? (
        <View style={[styles.badgeDot, { backgroundColor: palette.shu }]}>
          <Text style={[styles.badgeText, { color: palette.paper }]}>
            {badge > 99 ? '99+' : badge}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export default function TabsLayout() {
  const { palette, t } = useSumiTheme();
  const insets = useSafeAreaInsets();
  const cards = useAppStore((s) => s.cards);
  const dueCount = dueKeys(cards).length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.shu,
        tabBarInactiveTintColor: palette.inkFaint,
        tabBarStyle: {
          backgroundColor: palette.paper2,
          borderTopColor: palette.inkLine,
          height: 58 + insets.bottom,
          paddingBottom: Math.max(6, insets.bottom),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: SumiFonts.sansMedium,
          fontSize: 10,
          letterSpacing: 0.4,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t.nav.home,
          tabBarIcon: ({ focused }) => <KanjiTabIcon kanji="家" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="review"
        options={{
          title: t.nav.review,
          tabBarIcon: ({ focused }) => (
            <KanjiTabIcon kanji="復" focused={focused} badge={dueCount} />
          ),
        }}
      />
      <Tabs.Screen
        name="browse"
        options={{
          title: t.nav.browse,
          tabBarIcon: ({ focused }) => <KanjiTabIcon kanji="壁" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="sentences"
        options={{
          title: t.nav.sentences,
          tabBarIcon: ({ focused }) => <KanjiTabIcon kanji="文" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="write"
        options={{
          title: t.nav.write,
          tabBarIcon: ({ focused }) => <KanjiTabIcon kanji="筆" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 28,
  },
  iconKanji: {
    fontSize: 19,
    lineHeight: 22,
  },
  badgeDot: {
    position: 'absolute',
    top: -4,
    right: -12,
    borderRadius: 99,
    paddingHorizontal: 4,
    paddingVertical: 1,
    minWidth: 16,
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
});
