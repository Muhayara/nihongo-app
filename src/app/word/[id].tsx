import { Link, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  HankoStamp,
  MicroLabel,
  StageBadge,
  SumiButton,
  WashiCard,
} from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { getSumiDataset } from '@/data/sumi-dataset';
import { getSentencesContainingText } from '@/db/repositories';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { speakJapanese } from '@/services/tts-service';
import { humanInterval, retrievabilityOf } from '@/srs/fsrs-engine';
import { useAppStore } from '@/store/use-app-store';
import { SentenceBreakdown } from '@/types/nihongo';

export default function SumiWordDetailScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { palette, lang, t } = useSumiTheme();
  const data = useMemo(() => getSumiDataset(), []);

  const cards = useAppStore((s) => s.cards);
  const learnItems = useAppStore((s) => s.learnItems);
  const ttsRate = useAppStore((s) => s.ttsRate);

  const word = data.vocabById.get(id);
  const [sentences, setSentences] = useState<SentenceBreakdown[]>([]);

  useEffect(() => {
    if (!word) return;
    let active = true;
    getSentencesContainingText(word.w).then((list) => {
      if (active) setSentences(list);
    });
    return () => {
      active = false;
    };
  }, [word]);

  if (!word) {
    return (
      <View style={[styles.center, { backgroundColor: palette.paper }]}>
        <Text style={{ color: palette.inkSoft }}>Word not found.</Text>
      </View>
    );
  }

  const itemKey = `v:${word.id}` as const;
  const rec = cards[itemKey];
  const recallPct = rec ? Math.round(retrievabilityOf(rec) * 100) : null;

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: `${word.w} · ${word.r}` }} />

      <WashiCard watermark="語">
        <View style={styles.topRow}>
          <HankoStamp text={`N${word.lv}`} tone="shu" />
          <Pressable
            onPress={() => speakJapanese(word.w, ttsRate)}
            style={[styles.listenBtn, { borderColor: palette.inkLine }]}>
            <Text style={{ color: palette.inkSoft, fontSize: 12 }}>
              🔊 {t.item.listen}
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.wordBig, { color: palette.ink, fontFamily: SumiFonts.kyokasho }]}>
          {word.w}
        </Text>
        <Text style={[styles.reading, { color: palette.shu }]}>{word.r}</Text>
        <Text style={[styles.meaning, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
          {word.m}
        </Text>

        {word.k.length > 0 ? (
          <View style={{ marginTop: 16, gap: 8 }}>
            <MicroLabel>{t.item.madeOf}</MicroLabel>
            <View style={styles.kanjiRow}>
              {word.k.map((ch) => {
                const k = data.kanjiByChar.get(ch);
                if (!k) return null;
                return (
                  <Link key={ch} href={`/kanji/${ch}`} asChild>
                    <Pressable
                      style={[
                        styles.kanjiChip,
                        { backgroundColor: palette.paper, borderColor: palette.inkLine },
                      ]}>
                      <Text style={[styles.kanjiChar, { color: palette.ink, fontFamily: SumiFonts.kyokasho }]}>
                        {k.c}
                      </Text>
                      <Text style={{ color: palette.inkSoft, fontSize: 11 }}>{k.m[0]}</Text>
                    </Pressable>
                  </Link>
                );
              })}
            </View>
          </View>
        ) : null}
      </WashiCard>

      <WashiCard>
        <View style={styles.topRow}>
          <MicroLabel>{t.memory.title}</MicroLabel>
          <StageBadge card={rec} />
        </View>

        {rec ? (
          <Text style={{ color: palette.inkSoft, fontSize: 13 }}>
            {t.memory.next}:{' '}
            <Text style={{ color: palette.ink, fontWeight: '700' }}>
              {rec.due <= Date.now()
                ? t.memory.now
                : humanInterval(rec.due - Date.now(), lang)}
            </Text>
            {' · '}
            {t.memory.recall}: {recallPct}%
          </Text>
        ) : (
          <View style={{ gap: 8 }}>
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
      </WashiCard>

      {sentences.length > 0 ? (
        <WashiCard>
          <MicroLabel>{`文解析 · ${t.item.sentenceExamples} (${sentences.length})`}</MicroLabel>
          <View style={{ marginTop: 8, gap: 8 }}>
            {sentences.map((s) => (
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
  listenBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  wordBig: {
    fontSize: 46,
    lineHeight: 54,
  },
  reading: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  meaning: {
    fontSize: 18,
    marginTop: 6,
  },
  kanjiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kanjiChip: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  kanjiChar: {
    fontSize: 24,
  },
  sentRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 2,
  },
});
