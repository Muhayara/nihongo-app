import { Link } from 'expo-router';
import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { SumiFonts } from '@/constants/sumi-theme';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { CardRec, STAGES, stageOf } from '@/srs/fsrs-engine';
import { useAppStore } from '@/store/use-app-store';

export function WashiCard({
  children,
  watermark,
  style,
}: {
  children: ReactNode;
  watermark?: string;
  style?: ViewStyle;
}) {
  const { palette } = useSumiTheme();
  return (
    <View
      style={[
        styles.sheet,
        {
          backgroundColor: palette.paper2,
          borderColor: palette.inkLine,
        },
        style,
      ]}>
      {watermark ? (
        <Text
          pointerEvents="none"
          style={[
            styles.watermark,
            { color: palette.ink, fontFamily: SumiFonts.minchoBold },
          ]}>
          {watermark}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function MicroLabel({ children }: { children: string }) {
  const { palette } = useSumiTheme();
  return (
    <Text
      style={[
        styles.microLabel,
        { color: palette.inkFaint, fontFamily: SumiFonts.sansMedium },
      ]}>
      {children}
    </Text>
  );
}

export function HankoStamp({
  text,
  tone = 'shu',
}: {
  text: string;
  tone?: 'shu' | 'matcha' | 'ai' | 'kin';
}) {
  const { palette } = useSumiTheme();
  const color = palette[tone];
  return (
    <View style={[styles.hanko, { borderColor: color }]}>
      <Text
        style={[
          styles.hankoText,
          { color, fontFamily: SumiFonts.minchoBold },
        ]}>
        {text}
      </Text>
    </View>
  );
}

export function StageBadge({ card }: { card: CardRec | undefined }) {
  const { palette, lang } = useSumiTheme();
  const stage = stageOf(card);
  if (!stage) return null;
  const idx = STAGES.findIndex((s) => s.id === stage);
  const info = STAGES[idx];
  const color = palette.grow[Math.max(0, idx)] ?? palette.matcha;
  return (
    <View style={[styles.stageBadge, { borderColor: color }]}>
      <Text style={[styles.stageJp, { color, fontFamily: SumiFonts.minchoBold }]}>
        {info.jp}
      </Text>
      <Text style={[styles.stageName, { color: palette.inkSoft }]}>
        {lang === 'id' ? info.id_ : info.en}
      </Text>
    </View>
  );
}

export function SumiButton({
  label,
  onPress,
  tone = 'ink',
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  tone?: 'ink' | 'shu' | 'ghost' | 'matcha';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const { palette } = useSumiTheme();
  const bg =
    tone === 'shu'
      ? palette.shu
      : tone === 'matcha'
      ? palette.matcha
      : tone === 'ink'
      ? palette.ink
      : 'transparent';
  const textColor = tone === 'ghost' ? palette.ink : palette.paper;
  const borderColor = tone === 'ghost' ? palette.inkLine : bg;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
        style,
      ]}>
      <Text
        style={[
          styles.buttonText,
          { color: textColor, fontFamily: SumiFonts.sansBold },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function SumiTopBar({ title }: { title?: string }) {
  const { palette, isDark, lang } = useSumiTheme();
  const setLang = useAppStore((s) => s.setLang);
  const setPaperTheme = useAppStore((s) => s.setPaperTheme);

  return (
    <View
      style={[
        styles.topBar,
        {
          backgroundColor: palette.paper,
          borderBottomColor: palette.inkLine,
        },
      ]}>
      <View style={styles.brandRow}>
        <Text
          style={[
            styles.brandKanji,
            { color: palette.ink, fontFamily: SumiFonts.minchoBold },
          ]}>
          墨
        </Text>
        <Text style={[styles.brandLatin, { color: palette.inkSoft }]}>
          {title ? title.toUpperCase() : 'SUMI'}
        </Text>
      </View>

      <View style={styles.topActions}>
        <Link href="/kana" asChild>
          <Pressable style={[styles.pillBtn, { borderColor: palette.inkLine }]}>
            <Text style={[styles.pillText, { color: palette.inkSoft, fontFamily: SumiFonts.mincho }]}>
              仮
            </Text>
          </Pressable>
        </Link>
        <Link href="/stats" asChild>
          <Pressable style={[styles.pillBtn, { borderColor: palette.inkLine }]}>
            <Text style={[styles.pillText, { color: palette.inkSoft, fontFamily: SumiFonts.mincho }]}>
              庭
            </Text>
          </Pressable>
        </Link>
        <Link href="/settings" asChild>
          <Pressable style={[styles.pillBtn, { borderColor: palette.inkLine }]}>
            <Text style={[styles.pillText, { color: palette.inkSoft, fontFamily: SumiFonts.mincho }]}>
              設
            </Text>
          </Pressable>
        </Link>
        <Pressable
          onPress={() => setLang(lang === 'id' ? 'en' : 'id')}
          style={[styles.pillBtn, { borderColor: palette.inkLine }]}>
          <Text style={[styles.pillText, { color: palette.inkSoft }]}>
            {lang.toUpperCase()}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setPaperTheme(isDark ? 'washi' : 'yoru')}
          style={[styles.pillBtn, { borderColor: palette.inkLine }]}>
          <Text style={[styles.pillText, { color: palette.inkSoft, fontFamily: SumiFonts.mincho }]}>
            {isDark ? '夜' : '昼'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    borderWidth: 1,
    borderRadius: 2,
    padding: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  watermark: {
    position: 'absolute',
    right: -6,
    bottom: -24,
    fontSize: 112,
    opacity: 0.055,
    lineHeight: 120,
  },
  microLabel: {
    fontSize: 11,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
  },
  hanko: {
    borderWidth: 1.5,
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    transform: [{ rotate: '-3deg' }],
    alignSelf: 'flex-start',
  },
  hankoText: {
    fontSize: 12,
    fontWeight: '700',
  },
  stageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  stageJp: {
    fontSize: 12,
  },
  stageName: {
    fontSize: 11,
    fontWeight: '600',
  },
  button: {
    borderWidth: 1,
    borderRadius: 2,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 14,
    letterSpacing: 0.4,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    flex: 1,
  },
  brandKanji: {
    fontSize: 22,
  },
  brandLatin: {
    fontSize: 11,
    letterSpacing: 3.6,
    fontWeight: '700',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
