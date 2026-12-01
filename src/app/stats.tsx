import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { MicroLabel, WashiCard } from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { getSumiDataset } from '@/data/sumi-dataset';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { dayKey, Stage, stageOf, STAGES } from '@/srs/fsrs-engine';
import { useAppStore } from '@/store/use-app-store';
import { LEVELS } from '@/types/sumi';

export default function SumiStatsScreen() {
  const { palette, lang, t } = useSumiTheme();
  const data = useMemo(() => getSumiDataset(), []);

  const cards = useAppStore((s) => s.cards);
  const days = useAppStore((s) => s.days);
  const streak = useAppStore((s) => s.streak);
  const writing = useAppStore((s) => s.writing);

  const summary = useMemo(() => {
    const counts = Object.fromEntries(STAGES.map((s) => [s.id, 0])) as Record<
      Stage,
      number
    >;
    for (const rec of Object.values(cards)) {
      const st = stageOf(rec);
      if (st) counts[st] += 1;
    }

    let reviews = 0;
    let week = 0;
    let weekCorrect = 0;
    const weekSet = new Set(
      Array.from({ length: 7 }, (_, i) =>
        dayKey(new Date(Date.now() - i * 86_400_000))
      )
    );
    for (const [k, d] of Object.entries(days)) {
      reviews += d.reviews;
      if (weekSet.has(k)) {
        week += d.reviews;
        weekCorrect += d.correct;
      }
    }
    const written = Object.values(writing).reduce((a, b) => a + b, 0);
    return { counts, reviews, week, weekCorrect, written };
  }, [cards, days, writing]);

  // 18 weeks heatmap (fits mobile screen cleanly!)
  const heatmapWeeks = useMemo(() => {
    const weeks: { key: string; level: number }[][] = [];
    const now = new Date();
    const totalDays = 18 * 7;
    const start = new Date(now.getTime() - (totalDays - 1) * 86_400_000);
    for (let w = 0; w < 18; w++) {
      const col: { key: string; level: number }[] = [];
      for (let d = 0; d < 7; d++) {
        const dt = new Date(start.getTime() + (w * 7 + d) * 86_400_000);
        const k = dayKey(dt);
        const stat = days[k];
        const total = stat
          ? stat.reviews + stat.learned + stat.written
          : 0;
        const lv =
          total === 0
            ? 0
            : total < 5
            ? 1
            : total < 15
            ? 2
            : total < 30
            ? 3
            : total < 60
            ? 4
            : 5;
        col.push({ key: k, level: lv });
      }
      weeks.push(col);
    }
    return weeks;
  }, [days]);

  const totalItems = Object.keys(cards).length;
  const kanjiTotal = Object.keys(cards).filter((k) => k.startsWith('k:')).length;
  const retention = summary.week
    ? `${Math.round((summary.weekCorrect / summary.week) * 100)}%`
    : '—';

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={styles.container}>
      <Text style={[styles.jpHeading, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
        庭 · {t.stats.title}
      </Text>
      <Text style={[styles.intro, { color: palette.inkSoft }]}>
        {t.stats.intro}
      </Text>

      <View style={styles.grid}>
        {[
          { val: totalItems, label: t.stats.items },
          { val: kanjiTotal, label: t.home.kanjiUnit },
          { val: retention, label: t.stats.retention },
          { val: summary.reviews, label: t.stats.totalReviews },
          { val: summary.written, label: t.stats.written },
          { val: streak.best, label: t.stats.bestStreak },
        ].map((item) => (
          <WashiCard key={item.label} style={styles.statTile}>
            <Text style={[styles.statVal, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
              {item.val}
            </Text>
            <MicroLabel>{item.label}</MicroLabel>
          </WashiCard>
        ))}
      </View>

      {/* Growth Stages */}
      <WashiCard>
        <MicroLabel>{`成長 · ${t.stats.stages}`}</MicroLabel>
        <View style={styles.stageRow}>
          {STAGES.map((s, i) => (
            <View key={s.id} style={styles.stageCol}>
              <View
                style={[
                  styles.stageSwatch,
                  { backgroundColor: palette.grow[i] },
                ]}>
                <Text style={[styles.stageKanji, { color: palette.paper }]}>
                  {s.jp}
                </Text>
              </View>
              <Text style={[styles.stageCount, { color: palette.ink }]}>
                {summary.counts[s.id]}
              </Text>
              <Text style={[styles.stageLabel, { color: palette.inkFaint }]}>
                {lang === 'id' ? s.id_ : s.en}
              </Text>
            </View>
          ))}
        </View>
      </WashiCard>

      {/* Heatmap */}
      <WashiCard>
        <MicroLabel>{`歩み · ${t.stats.activity}`}</MicroLabel>
        <View style={styles.heatWrap}>
          {heatmapWeeks.map((col, wIdx) => (
            <View key={wIdx} style={styles.heatCol}>
              {col.map((cell) => (
                <View
                  key={cell.key}
                  style={[
                    styles.heatCell,
                    { backgroundColor: palette.heat[cell.level] },
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
      </WashiCard>

      {/* Per Level */}
      <WashiCard>
        <MicroLabel>{`級別 · ${t.stats.byLevel}`}</MicroLabel>
        <View style={styles.levelList}>
          {LEVELS.map((lv) => {
            const kList = data.kanji.filter((k) => k.lv === lv);
            const vList = data.vocab.filter((v) => v.lv === lv);
            const kl = kList.filter((k) => Boolean(cards[`k:${k.c}`])).length;
            const wl = vList.filter((v) => Boolean(cards[`v:${v.id}`])).length;
            const totalLv = kList.length + vList.length;
            const pct = totalLv > 0 ? Math.round(((kl + wl) / totalLv) * 100) : 0;
            return (
              <View
                key={lv}
                style={[styles.levelRow, { borderBottomColor: palette.inkLine }]}>
                <Text style={[styles.lvTitle, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
                  N{lv}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.lvSub, { color: palette.inkSoft }]}>
                    {t.home.kanjiUnit}: {kl}/{kList.length} · {t.home.wordUnit}: {wl}/{vList.length}
                  </Text>
                  <View style={[styles.barTrack, { backgroundColor: palette.paper3 }]}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${pct}%`, backgroundColor: palette.shu },
                      ]}
                    />
                  </View>
                </View>
                <Text style={[styles.pctText, { color: palette.ink }]}>{pct}%</Text>
              </View>
            );
          })}
        </View>
        <Text style={[styles.noteText, { color: palette.inkFaint }]}>
          {t.stats.masteredNote}
        </Text>
      </WashiCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  jpHeading: {
    fontSize: 22,
  },
  intro: {
    fontSize: 13,
    lineHeight: 19,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statTile: {
    width: '48.2%',
    gap: 4,
  },
  statVal: {
    fontSize: 28,
  },
  stageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  stageCol: {
    alignItems: 'center',
    gap: 4,
  },
  stageSwatch: {
    width: 38,
    height: 38,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageKanji: {
    fontSize: 18,
    fontWeight: '700',
  },
  stageCount: {
    fontSize: 15,
    fontWeight: '700',
  },
  stageLabel: {
    fontSize: 10,
  },
  heatWrap: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 12,
    justifyContent: 'space-between',
  },
  heatCol: {
    gap: 3,
    flex: 1,
  },
  heatCell: {
    aspectRatio: 1,
    borderRadius: 1,
  },
  levelList: {
    marginTop: 8,
    gap: 10,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  lvTitle: {
    fontSize: 18,
    width: 34,
  },
  lvSub: {
    fontSize: 11,
    marginBottom: 4,
  },
  barTrack: {
    height: 6,
    borderRadius: 1,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
  },
  pctText: {
    fontSize: 12,
    fontWeight: '700',
    width: 36,
    textAlign: 'right',
  },
  noteText: {
    fontSize: 11,
    marginTop: 10,
    lineHeight: 16,
  },
});
