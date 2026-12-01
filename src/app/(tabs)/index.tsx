import { Link, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  HankoStamp,
  MicroLabel,
  SumiButton,
  SumiTopBar,
  WashiCard,
} from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { PROVERBS } from '@/data/proverbs';
import { getSumiDataset, nextSumiLessons } from '@/data/sumi-dataset';
import { getDashboardStats } from '@/db/repositories';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { dailyIndex, greeting, japaneseDate } from '@/lib/jdate';
import { speakJapanese } from '@/services/tts-service';
import {
  dayKey,
  dueKeys,
  humanInterval,
  liveStreak,
  stageOf,
} from '@/srs/fsrs-engine';
import { useAppStore } from '@/store/use-app-store';
import { LEVELS } from '@/types/sumi';

export default function SumiHomeScreen() {
  const { palette, lang, t } = useSumiTheme();
  const router = useRouter();
  const data = useMemo(() => getSumiDataset(), []);

  const cards = useAppStore((s) => s.cards);
  const days = useAppStore((s) => s.days);
  const streak = useAppStore((s) => s.streak);
  const sumiSettings = useAppStore((s) => s.sumiSettings);
  const ttsRate = useAppStore((s) => s.ttsRate);
  const dataRevision = useAppStore((s) => s.dataRevision);

  const [sentenceStats, setSentenceStats] = useState({
    totalSentences: 40,
    dueSrsCount: 0,
  });

  useEffect(() => {
    let active = true;
    getDashboardStats().then((s) => {
      if (active) {
        setSentenceStats({
          totalSentences: s.totalSentences,
          dueSrsCount: s.dueSrsCount,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [dataRevision]);

  const now = Date.now();
  const due = dueKeys(cards, now).length;
  const learnedCount = Object.keys(cards).length;
  const todayStats = days[dayKey()];
  const learnedToday = todayStats?.learned ?? 0;
  const leftToday = Math.max(0, sumiSettings.dailyNew - learnedToday);
  const upcoming = useMemo(
    () =>
      nextSumiLessons(
        data,
        cards,
        sumiSettings.levels,
        Math.max(leftToday, sumiSettings.batch, 1)
      ),
    [cards, data, leftToday, sumiSettings.batch, sumiSettings.levels]
  );
  const lessonsReady = Math.min(leftToday, upcoming.length);
  const nextDue = Object.values(cards).reduce(
    (m, c) => (c.due > now ? Math.min(m, c.due) : m),
    Infinity
  );

  const g = greeting(new Date(now));
  const jDate = japaneseDate(new Date(now));
  const fresh = learnedCount === 0;
  const currentStreak = liveStreak(streak, new Date(now));

  const n5Kanji = useMemo(() => data.kanji.filter((k) => k.lv === 5), [data]);
  const kanjiToday = n5Kanji[dailyIndex(n5Kanji.length, new Date(now), 7)];
  const proverbToday = PROVERBS[dailyIndex(PROVERBS.length, new Date(now), 13)];

  const labelOf = (key: string) =>
    key.startsWith('k:')
      ? key.slice(2)
      : data.vocabById.get(key.slice(2))?.w ?? '';

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeRoot, { backgroundColor: palette.paper }]}>
      <SumiTopBar />

      <ScrollView
        style={{ backgroundColor: palette.paper }}
        contentContainerStyle={styles.container}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.dateRow}>
            <Text style={[styles.dateText, { color: palette.inkFaint, fontFamily: SumiFonts.mincho }]}>
              {jDate.era}  {jDate.day}{' '}
            </Text>
            <Text style={[styles.dateText, { color: palette.shu, fontFamily: SumiFonts.mincho }]}>
              {jDate.weekday}
            </Text>
          </View>

          <Text
            style={[
              styles.heroTitle,
              { color: palette.ink, fontFamily: SumiFonts.minchoBold },
            ]}>
            {fresh ? 'はじめまして' : g.jp}
          </Text>

          <Text style={[styles.tagline, { color: palette.inkSoft, fontFamily: SumiFonts.sans }]}>
            <Text style={{ color: palette.ink, fontFamily: SumiFonts.sansMedium }}>
              {fresh ? t.home.welcome : t.greeting[g.key]}.{' '}
            </Text>
            {t.home.tagline}
          </Text>
        </View>

        {/* Primary Cards: Review & Learn */}
        <View style={styles.pairCol}>
          <WashiCard watermark="復">
            <MicroLabel>{`復習 · ${t.nav.review}`}</MicroLabel>
            <View style={styles.bigCountRow}>
              <Text
                style={[
                  styles.bigCount,
                  { color: due ? palette.ink : palette.inkFaint, fontFamily: SumiFonts.minchoBold },
                ]}>
                {due}
              </Text>
              <Text style={[styles.bigUnit, { color: palette.inkSoft }]}>
                {t.home.due}
              </Text>
            </View>
            {due > 0 ? (
              <SumiButton
                label={`${t.home.startReview} →`}
                tone="shu"
                onPress={() => router.push('/(tabs)/review')}
                style={styles.cardBtn}
              />
            ) : (
              <Text style={[styles.restText, { color: palette.inkSoft }]}>
                {t.home.allCaught}
                {Number.isFinite(nextDue)
                  ? ` ${t.home.nextReview} ${humanInterval(nextDue - now, lang)}.`
                  : ''}
              </Text>
            )}
          </WashiCard>

          <WashiCard watermark="学">
            <MicroLabel>{`学習 · ${t.nav.learn}`}</MicroLabel>
            <View style={styles.bigCountRow}>
              <Text
                style={[
                  styles.bigCount,
                  {
                    color: lessonsReady ? palette.ink : palette.inkFaint,
                    fontFamily: SumiFonts.minchoBold,
                  },
                ]}>
                {lessonsReady}
              </Text>
              <Text style={[styles.bigUnit, { color: palette.inkSoft }]}>
                {t.home.lessons}
              </Text>
            </View>
            {upcoming.length > 0 ? (
              <View style={styles.nextUpRow}>
                {upcoming.slice(0, 6).map((k, idx) => (
                  <Text
                    key={k}
                    style={[
                      styles.nextUpChar,
                      {
                        color: palette.ink,
                        opacity: 1 - idx * 0.14,
                        fontFamily: SumiFonts.kyokasho,
                      },
                    ]}>
                    {labelOf(k)}
                  </Text>
                ))}
              </View>
            ) : null}
            <SumiButton
              label={
                lessonsReady > 0
                  ? `${fresh ? t.home.begin : t.home.startLessons} →`
                  : `${t.home.bonus} →`
              }
              tone={lessonsReady > 0 ? 'ink' : 'ghost'}
              onPress={() => router.push('/learn')}
              style={styles.cardBtn}
            />
          </WashiCard>
        </View>

        {/* Pelengkap: Sentence Dissection & Conversations + AI */}
        <WashiCard watermark="文">
          <View style={styles.rowBetween}>
            <MicroLabel>{`文解析 · ${t.home.sentencesTitle}`}</MicroLabel>
            <HankoStamp text={`${sentenceStats.totalSentences} 文`} tone="ai" />
          </View>
          <Text style={[styles.sentencesDesc, { color: palette.inkSoft }]}>
            {t.home.sentencesDesc}
          </Text>
          <View style={styles.dualBtns}>
            <SumiButton
              label={`${t.home.openSentences} →`}
              tone="ink"
              onPress={() => router.push('/(tabs)/sentences')}
              style={{ flex: 1 }}
            />
            <SumiButton
              label={t.home.openAi}
              tone="shu"
              onPress={() => router.push('/analyze')}
              style={{ flex: 1 }}
            />
          </View>
        </WashiCard>

        {/* Streak & Quick Links */}
        <View style={styles.quickGrid}>
          <WashiCard style={styles.halfCard}>
            <MicroLabel>{t.home.streak}</MicroLabel>
            <Text style={[styles.miniStatNum, { color: palette.shu, fontFamily: SumiFonts.minchoBold }]}>
              {currentStreak}
            </Text>
            <Text style={[styles.miniStatSub, { color: palette.inkFaint }]}>
              {t.home.best}: {streak.best} · {todayStats?.reviews ?? 0} {t.home.today}
            </Text>
          </WashiCard>

          <WashiCard style={styles.halfCard}>
            <MicroLabel>{t.home.planted}</MicroLabel>
            <Text style={[styles.miniStatNum, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
              {learnedCount}
            </Text>
            <Text style={[styles.miniStatSub, { color: palette.inkFaint }]}>
              {sentenceStats.dueSrsCount} {t.review.sentenceBookmarks}
            </Text>
          </WashiCard>
        </View>

        {/* Quick Navigation Pills for Kana & Garden */}
        <View style={styles.dualBtns}>
          <SumiButton
            label={`仮 · ${t.home.openKana}`}
            tone="ghost"
            onPress={() => router.push('/kana')}
            style={{ flex: 1 }}
          />
          <SumiButton
            label={`庭 · ${t.home.openGarden}`}
            tone="ghost"
            onPress={() => router.push('/stats')}
            style={{ flex: 1 }}
          />
        </View>

        {/* Kanji of the Day + Proverb */}
        {kanjiToday ? (
          <Link href={`/kanji/${kanjiToday.c}`} asChild>
            <Pressable>
              <WashiCard>
                <View style={styles.rowBetween}>
                  <MicroLabel>{t.home.kanjiOfDay}</MicroLabel>
                  <HankoStamp text={`N${kanjiToday.lv}`} tone="shu" />
                </View>
                <View style={styles.kotdRow}>
                  <Text style={[styles.kotdChar, { color: palette.ink, fontFamily: SumiFonts.kyokasho }]}>
                    {kanjiToday.c}
                  </Text>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.kotdMeaning, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
                      {kanjiToday.m.slice(0, 3).join(', ')}
                    </Text>
                    <Text style={[styles.kotdReadings, { color: palette.inkSoft }]}>
                      {kanjiToday.on.slice(0, 2).join(' · ')}
                      {kanjiToday.kun.length > 0 ? `  /  ${kanjiToday.kun.slice(0, 2).join(' · ')}` : ''}
                    </Text>
                  </View>
                </View>
              </WashiCard>
            </Pressable>
          </Link>
        ) : null}

        <Pressable onPress={() => speakJapanese(proverbToday.jp, ttsRate)}>
          <WashiCard watermark="諺">
            <MicroLabel>{t.home.proverb}</MicroLabel>
            <Text style={[styles.proverbJp, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
              {proverbToday.jp}
            </Text>
            <Text style={[styles.proverbKana, { color: palette.inkFaint }]}>
              {proverbToday.kana}  ·  🔊
            </Text>
            <Text style={[styles.proverbTrans, { color: palette.inkSoft }]}>
              {lang === 'id' ? proverbToday.id : proverbToday.en}
            </Text>
          </WashiCard>
        </Pressable>

        {/* Mini Ink Wall */}
        <WashiCard>
          <View style={styles.rowBetween}>
            <MicroLabel>{`漢字の壁 · ${t.home.wall}`}</MicroLabel>
            <Pressable onPress={() => router.push('/(tabs)/browse')}>
              <Text style={[styles.wallLink, { color: palette.shu }]}>
                {t.home.openWall} →
              </Text>
            </Pressable>
          </View>
          <Text style={[styles.wallHint, { color: palette.inkSoft }]}>
            {t.home.wallHint}
          </Text>
          <View style={styles.levelSummaryRow}>
            {LEVELS.map((lv) => {
              const allLv = data.kanji.filter((k) => k.lv === lv);
              const learnedLv = allLv.filter((k) => Boolean(cards[`k:${k.c}`])).length;
              return (
                <View
                  key={lv}
                  style={[styles.levelBox, { borderColor: palette.inkLine }]}>
                  <Text style={[styles.levelName, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
                    N{lv}
                  </Text>
                  <Text style={[styles.levelNum, { color: palette.inkSoft }]}>
                    {learnedLv}/{allLv.length}
                  </Text>
                </View>
              );
            })}
          </View>
          <View style={styles.miniWallGrid}>
            {n5Kanji.slice(0, 40).map((k) => {
              const st = stageOf(cards[`k:${k.c}`]);
              const opacity = !st ? 0.25 : st === 'seed' ? 0.5 : st === 'sprout' ? 0.7 : 1;
              return (
                <Text
                  key={k.c}
                  style={[
                    styles.miniWallChar,
                    { color: palette.ink, opacity, fontFamily: SumiFonts.kyokasho },
                  ]}>
                  {k.c}
                </Text>
              );
            })}
          </View>
        </WashiCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeRoot: { flex: 1 },
  container: {
    padding: 16,
    gap: 16,
    paddingBottom: 28,
  },
  hero: {
    gap: 6,
    paddingVertical: 4,
  },
  dateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dateText: {
    fontSize: 12,
    letterSpacing: 2,
  },
  heroTitle: {
    fontSize: 42,
    lineHeight: 50,
  },
  tagline: {
    fontSize: 13,
    lineHeight: 20,
  },
  pairCol: {
    gap: 12,
  },
  bigCountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 8,
  },
  bigCount: {
    fontSize: 44,
    lineHeight: 50,
  },
  bigUnit: {
    fontSize: 13,
  },
  cardBtn: {
    marginTop: 14,
  },
  restText: {
    fontSize: 13,
    marginTop: 10,
    lineHeight: 19,
  },
  nextUpRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  nextUpChar: {
    fontSize: 20,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sentencesDesc: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 12,
  },
  dualBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  halfCard: {
    flex: 1,
    gap: 4,
  },
  miniStatNum: {
    fontSize: 28,
    marginTop: 4,
  },
  miniStatSub: {
    fontSize: 11,
  },
  kotdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 8,
  },
  kotdChar: {
    fontSize: 52,
    lineHeight: 58,
  },
  kotdMeaning: {
    fontSize: 16,
  },
  kotdReadings: {
    fontSize: 12,
  },
  proverbJp: {
    fontSize: 22,
    marginTop: 8,
  },
  proverbKana: {
    fontSize: 12,
    marginTop: 2,
  },
  proverbTrans: {
    fontSize: 13,
    marginTop: 6,
    lineHeight: 19,
  },
  wallLink: {
    fontSize: 12,
    fontWeight: '700',
  },
  wallHint: {
    fontSize: 12,
    marginTop: 6,
  },
  levelSummaryRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  levelBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 2,
    paddingVertical: 6,
    alignItems: 'center',
  },
  levelName: {
    fontSize: 14,
  },
  levelNum: {
    fontSize: 10,
  },
  miniWallGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  miniWallChar: {
    fontSize: 19,
    width: 24,
    textAlign: 'center',
  },
});
