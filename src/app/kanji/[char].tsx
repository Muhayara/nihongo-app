import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { StrokeOrder } from '@/components/sumi/stroke-order';
import {
  HankoStamp,
  MicroLabel,
  StageBadge,
  SumiButton,
  WashiCard,
} from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { getStrokesForChar, getSumiDataset } from '@/data/sumi-dataset';
import { getSentencesContainingText } from '@/db/repositories';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { kunPlain } from '@/lib/answer';
import { speakJapanese } from '@/services/tts-service';
import { humanInterval, retrievabilityOf } from '@/srs/fsrs-engine';
import { useAppStore } from '@/store/use-app-store';
import { SentenceBreakdown } from '@/types/nihongo';

export default function SumiKanjiDetailScreen() {
  const { char = '' } = useLocalSearchParams<{ char: string }>();
  const router = useRouter();
  const { palette, lang, t } = useSumiTheme();
  const data = useMemo(() => getSumiDataset(), []);

  const cards = useAppStore((s) => s.cards);
  const learnItems = useAppStore((s) => s.learnItems);
  const ttsRate = useAppStore((s) => s.ttsRate);

  const kanji = data.kanjiByChar.get(char);
  const strokes = getStrokesForChar(char);
  const relatedVocab = useMemo(
    () => (kanji ? data.vocabByKanji.get(kanji.c) ?? [] : []),
    [data, kanji]
  );

  const [relatedSentences, setRelatedSentences] = useState<SentenceBreakdown[]>([]);

  useEffect(() => {
    if (!char) return;
    let active = true;
    getSentencesContainingText(char).then((list) => {
      if (active) setRelatedSentences(list);
    });
    return () => {
      active = false;
    };
  }, [char]);

  if (!kanji) {
    return (
      <View style={[styles.center, { backgroundColor: palette.paper }]}>
        <Text style={{ color: palette.inkSoft }}>Kanji not found.</Text>
      </View>
    );
  }

  const itemKey = `k:${kanji.c}` as const;
  const rec = cards[itemKey];
  const now = new Date();
  const recallPct = rec ? Math.round(retrievabilityOf(rec, now) * 100) : null;

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: `${kanji.c} · ${kanji.m[0]}` }} />

      <WashiCard>
        <View style={styles.topRow}>
          <HankoStamp text={`N${kanji.lv}`} tone="shu" />
          <MicroLabel>
            {`${kanji.s} ${t.item.strokes}${kanji.g ? ` · ${t.item.grade} ${kanji.g}` : ''}`}
          </MicroLabel>
        </View>

        <View style={styles.heroRow}>
          <StrokeOrder char={kanji.c} size={150} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[styles.meaning, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
              {kanji.m.join(', ')}
            </Text>
            <Pressable
              onPress={() => speakJapanese(kanji.c, ttsRate)}
              style={[styles.listenBtn, { borderColor: palette.inkLine }]}>
              <Text style={{ color: palette.inkSoft, fontSize: 12 }}>
                🔊 {t.item.listen}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.readingsRow}>
          <View style={{ flex: 1 }}>
            <MicroLabel>{t.item.on}</MicroLabel>
            <Text style={[styles.readingVal, { color: palette.ink }]}>
              {kanji.on.join(' · ') || '—'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <MicroLabel>{t.item.kun}</MicroLabel>
            <Text style={[styles.readingVal, { color: palette.ink }]}>
              {kanji.kun.map(kunPlain).join(' · ') || '—'}
            </Text>
          </View>
        </View>

        {strokes && strokes.p.length > 0 ? (
          <View style={{ marginTop: 12, gap: 6 }}>
            <MicroLabel>{t.item.components}</MicroLabel>
            <View style={styles.compRow}>
              {strokes.p.map((comp, idx) => (
                <View
                  key={`${comp.e}-${idx}`}
                  style={[
                    styles.compPill,
                    {
                      borderColor: comp.r ? palette.shu : palette.inkLine,
                      backgroundColor: palette.paper,
                    },
                  ]}>
                  <Text
                    style={{
                      color: comp.r ? palette.shu : palette.ink,
                      fontFamily: SumiFonts.kyokasho,
                      fontSize: 16,
                    }}>
                    {comp.e}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </WashiCard>

      {/* Memory Card */}
      <WashiCard>
        <View style={styles.topRow}>
          <MicroLabel>{t.memory.title}</MicroLabel>
          <StageBadge card={rec} />
        </View>

        {rec ? (
          <View style={styles.memGrid}>
            <Text style={[styles.memLine, { color: palette.inkSoft }]}>
              {t.memory.next}:{' '}
              <Text style={{ color: palette.ink, fontWeight: '700' }}>
                {rec.due <= Date.now()
                  ? t.memory.now
                  : humanInterval(rec.due - Date.now(), lang)}
              </Text>
            </Text>
            <Text style={[styles.memLine, { color: palette.inkSoft }]}>
              {t.memory.recall}:{' '}
              <Text style={{ color: palette.ink, fontWeight: '700' }}>
                {recallPct}%
              </Text>
              {' · '}
              {t.memory.reviews}: {rec.reps}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 8, marginTop: 8 }}>
            <Text style={{ color: palette.inkFaint, fontSize: 12 }}>
              {t.memory.learnNote}
            </Text>
            <SumiButton
              label={t.memory.learnNow}
              tone="shu"
              onPress={() => learnItems([itemKey])}
            />
          </View>
        )}

        <SumiButton
          label={`筆 ${t.item.practise}`}
          tone="ghost"
          onPress={() => router.push(`/(tabs)/write?char=${encodeURIComponent(kanji.c)}`)}
          style={{ marginTop: 10 }}
        />
      </WashiCard>

      {/* Related Words */}
      <WashiCard>
        <MicroLabel>{`${t.item.examples} (${relatedVocab.length})`}</MicroLabel>
        {relatedVocab.length === 0 ? (
          <Text style={{ color: palette.inkFaint, fontSize: 12, marginTop: 6 }}>
            {t.item.noExamples}
          </Text>
        ) : (
          <View style={styles.listWrap}>
            {relatedVocab.slice(0, 12).map((v) => (
              <Link key={v.id} href={`/word/${v.id}`} asChild>
                <Pressable style={[styles.relRow, { borderBottomColor: palette.inkLine }]}>
                  <Text style={[styles.relJp, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
                    {v.w}
                  </Text>
                  <Text style={{ color: palette.inkFaint, fontSize: 12 }}>{v.r}</Text>
                  <Text
                    numberOfLines={1}
                    style={{ color: palette.inkSoft, fontSize: 12, flex: 1, textAlign: 'right' }}>
                    {v.m}
                  </Text>
                </Pressable>
              </Link>
            ))}
          </View>
        )}
      </WashiCard>

      {/* Sentence Dissection Links */}
      {relatedSentences.length > 0 ? (
        <WashiCard>
          <MicroLabel>{`文解析 · ${t.item.sentenceExamples} (${relatedSentences.length})`}</MicroLabel>
          <View style={styles.listWrap}>
            {relatedSentences.map((s) => (
              <Link key={s.id} href={`/dissect/${s.id}`} asChild>
                <Pressable style={[styles.sentRow, { borderBottomColor: palette.inkLine }]}>
                  <Text style={{ color: palette.ink, fontSize: 15, fontWeight: '700' }}>
                    {s.japanese}
                  </Text>
                  <Text style={{ color: palette.inkSoft, fontSize: 12 }}>
                    {s.translationId}
                  </Text>
                </Pressable>
              </Link>
            ))}
          </View>
        </WashiCard>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  meaning: {
    fontSize: 18,
    lineHeight: 24,
  },
  listenBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  readingsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  readingVal: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
  },
  compRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  compPill: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  memGrid: {
    gap: 4,
  },
  memLine: {
    fontSize: 13,
  },
  listWrap: {
    marginTop: 8,
    gap: 6,
  },
  relRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  relJp: {
    fontSize: 17,
  },
  sentRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 2,
  },
});
