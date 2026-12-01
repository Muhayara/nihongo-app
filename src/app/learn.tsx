import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { toHiragana } from 'wanakana';

import { StrokeOrder } from '@/components/sumi/stroke-order';
import {
  HankoStamp,
  MicroLabel,
  SumiButton,
  WashiCard,
} from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { getSumiDataset, nextSumiLessons } from '@/data/sumi-dataset';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import {
  checkMeaning,
  checkReading,
  kanjiReadings,
  kunPlain,
  meaningVariants,
  meaningsOf,
  vocabReadings,
} from '@/lib/answer';
import { speakJapanese } from '@/services/tts-service';
import { dayKey } from '@/srs/fsrs-engine';
import { useAppStore } from '@/store/use-app-store';
import { ItemKey } from '@/types/sumi';

export default function SumiLearnScreen() {
  const { palette, t } = useSumiTheme();
  const router = useRouter();
  const data = useMemo(() => getSumiDataset(), []);

  const cards = useAppStore((s) => s.cards);
  const days = useAppStore((s) => s.days);
  const sumiSettings = useAppStore((s) => s.sumiSettings);
  const learnItems = useAppStore((s) => s.learnItems);
  const ttsRate = useAppStore((s) => s.ttsRate);

  const [bonusMode, setBonusMode] = useState(false);
  const learnedToday = days[dayKey()]?.learned ?? 0;
  const remainingToday = Math.max(0, sumiSettings.dailyNew - learnedToday);

  const batch = useMemo(() => {
    const cap = bonusMode
      ? sumiSettings.batch
      : Math.min(remainingToday, sumiSettings.batch);
    if (cap <= 0) return [] as ItemKey[];
    return nextSumiLessons(data, cards, sumiSettings.levels, cap);
  }, [bonusMode, cards, data, remainingToday, sumiSettings.batch, sumiSettings.levels]);

  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<'study' | 'quiz' | 'done'>('study');
  const [quizQueue, setQuizQueue] = useState<ItemKey[]>([]);
  const [quizPhase, setQuizPhase] = useState<'meaning' | 'reading'>('meaning');
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [plantedCount, setPlantedCount] = useState(0);

  if (stage === 'done') {
    return (
      <ScrollView
        style={{ backgroundColor: palette.paper }}
        contentContainerStyle={styles.container}>
        <WashiCard watermark="芽">
          <MicroLabel>{t.learn.title}</MicroLabel>
          <Text style={[styles.doneTitle, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
            {plantedCount} {t.learn.planted}
          </Text>
          <Text style={[styles.doneSub, { color: palette.inkSoft }]}>
            {t.learn.plantedNote}
          </Text>
          <View style={styles.doneBtns}>
            <SumiButton
              label={t.learn.another}
              tone="shu"
              onPress={() => {
                setBonusMode(true);
                setIndex(0);
                setStage('study');
              }}
            />
            <SumiButton
              label={t.review.home}
              tone="ghost"
              onPress={() => router.replace('/(tabs)')}
            />
          </View>
        </WashiCard>
      </ScrollView>
    );
  }

  if (batch.length === 0) {
    const anyLeft =
      nextSumiLessons(data, cards, sumiSettings.levels, 1).length > 0;
    return (
      <ScrollView
        style={{ backgroundColor: palette.paper }}
        contentContainerStyle={styles.container}>
        <WashiCard watermark="休">
          <MicroLabel>{t.learn.title}</MicroLabel>
          <Text style={[styles.doneTitle, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
            {anyLeft ? t.home.limitShort : t.learn.none}
          </Text>
          <Text style={[styles.doneSub, { color: palette.inkSoft }]}>
            {anyLeft ? t.learn.limit : t.learn.none}
          </Text>
          <View style={styles.doneBtns}>
            {anyLeft ? (
              <SumiButton
                label={t.learn.anyway}
                tone="shu"
                onPress={() => setBonusMode(true)}
              />
            ) : null}
            <SumiButton
              label={t.review.home}
              tone="ghost"
              onPress={() => router.back()}
            />
          </View>
        </WashiCard>
      </ScrollView>
    );
  }

  if (stage === 'quiz') {
    const qKey = quizQueue[0];
    const qItem = qKey?.startsWith('k:')
      ? data.kanjiByChar.get(qKey.slice(2))
      : data.vocabById.get(qKey?.slice(2) ?? '');
    const qDisplay = qItem ? ('c' in qItem ? qItem.c : qItem.w) : '';

    const handleCheck = () => {
      if (!qItem || feedback) return;
      if (quizPhase === 'meaning') {
        const ok =
          checkMeaning(input, meaningVariants(meaningsOf(qItem))) !== 'wrong';
        setFeedback({
          ok,
          text: ok
            ? t.review.correct
            : `${t.review.answerWas}: ${meaningsOf(qItem)[0]}`,
        });
      } else {
        const accepted =
          'c' in qItem ? kanjiReadings(qItem) : vocabReadings(qItem);
        const ok = checkReading(input, accepted) === 'exact';
        setFeedback({
          ok,
          text: ok
            ? t.review.correct
            : `${t.review.answerWas}: ${
                'c' in qItem
                  ? [...qItem.on, ...qItem.kun.map(kunPlain)][0] ?? ''
                  : qItem.r
              }`,
        });
      }
    };

    const handleNextQuiz = () => {
      if (!feedback || !qKey) return;
      const ok = feedback.ok;
      if (quizPhase === 'meaning' && ok) {
        setQuizPhase('reading');
        setInput('');
        setFeedback(null);
        return;
      }

      const rest = quizQueue.slice(1);
      const nextQueue = ok ? rest : [...rest, qKey];
      setFeedback(null);
      setInput('');
      setQuizPhase('meaning');

      if (nextQueue.length === 0) {
        learnItems(batch);
        setPlantedCount(batch.length);
        setStage('done');
      } else {
        setQuizQueue(nextQueue);
      }
    };

    return (
      <ScrollView
        style={{ backgroundColor: palette.paper }}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled">
        <MicroLabel>{`${t.learn.quizTitle} · ${quizQueue.length} ${t.review.left}`}</MicroLabel>
        <Text style={[styles.intro, { color: palette.inkSoft }]}>
          {t.learn.quizIntro}
        </Text>

        <WashiCard>
          <View style={styles.centerBox}>
            <Text style={[styles.studyBig, { color: palette.ink, fontFamily: SumiFonts.kyokasho }]}>
              {qDisplay}
            </Text>
          </View>
          <MicroLabel>
            {quizPhase === 'meaning' ? t.review.meaningQ : t.review.readingQ}
          </MicroLabel>
          <TextInput
            value={input}
            onChangeText={(txt) =>
              setInput(
                quizPhase === 'reading' ? toHiragana(txt, { IMEMode: true }) : txt
              )
            }
            editable={!feedback}
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={handleCheck}
            placeholder={
              quizPhase === 'meaning' ? t.review.typeMeaning : t.review.typeReading
            }
            placeholderTextColor={palette.inkFaint}
            style={[
              styles.inputLine,
              {
                color: palette.ink,
                borderBottomColor: feedback
                  ? feedback.ok
                    ? palette.matcha
                    : palette.shu
                  : palette.inkLine,
              },
            ]}
          />

          {!feedback ? (
            <SumiButton
              label={t.review.check}
              tone="ink"
              onPress={handleCheck}
              disabled={!input.trim()}
              style={{ marginTop: 12 }}
            />
          ) : (
            <View style={{ gap: 10, marginTop: 12 }}>
              <View style={styles.verdictRow}>
                <HankoStamp
                  text={feedback.ok ? '○' : '×'}
                  tone={feedback.ok ? 'matcha' : 'shu'}
                />
                <Text
                  style={{
                    color: feedback.ok ? palette.matcha : palette.shu,
                    fontWeight: '700',
                    flex: 1,
                  }}>
                  {feedback.text}
                </Text>
              </View>
              <SumiButton
                label={`${t.review.continue} →`}
                tone="shu"
                onPress={handleNextQuiz}
              />
            </View>
          )}
        </WashiCard>
      </ScrollView>
    );
  }

  const currentKey = batch[Math.min(index, batch.length - 1)];
  const currentItem = currentKey.startsWith('k:')
    ? data.kanjiByChar.get(currentKey.slice(2))
    : data.vocabById.get(currentKey.slice(2));

  if (!currentItem) return null;

  const isKanji = 'c' in currentItem;
  const charText = isKanji ? currentItem.c : currentItem.w;

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={styles.container}>
      <View style={styles.topMeta}>
        <MicroLabel>
          {`${index + 1} ${t.learn.of} ${batch.length}`}
        </MicroLabel>
        <HankoStamp text={`N${currentItem.lv}`} tone="shu" />
      </View>

      <WashiCard>
        <View style={styles.studyHead}>
          <Text
            style={[
              styles.studyBig,
              { color: palette.ink, fontFamily: SumiFonts.kyokasho },
            ]}>
            {charText}
          </Text>
          <Pressable
            onPress={() => speakJapanese(charText, ttsRate)}
            style={[styles.listenBtn, { borderColor: palette.inkLine }]}>
            <Text style={{ color: palette.inkSoft, fontSize: 12 }}>
              🔊 {t.item.listen}
            </Text>
          </Pressable>
        </View>

        <MicroLabel>{t.item.meaning}</MicroLabel>
        <Text style={[styles.studyMeaning, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
          {meaningsOf(currentItem).join(', ')}
        </Text>

        {isKanji ? (
          <View style={styles.kanjiExtra}>
            <View style={styles.readingsGrid}>
              <View style={{ flex: 1 }}>
                <MicroLabel>{t.item.on}</MicroLabel>
                <Text style={[styles.readingVal, { color: palette.ink }]}>
                  {currentItem.on.join(' · ') || '—'}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <MicroLabel>{t.item.kun}</MicroLabel>
                <Text style={[styles.readingVal, { color: palette.ink }]}>
                  {currentItem.kun.map(kunPlain).join(' · ') || '—'}
                </Text>
              </View>
            </View>

            <View style={{ alignItems: 'center', marginTop: 12 }}>
              <StrokeOrder char={currentItem.c} size={180} />
            </View>
          </View>
        ) : (
          <View style={{ marginTop: 10, gap: 4 }}>
            <MicroLabel>{t.item.reading}</MicroLabel>
            <Text style={[styles.readingVal, { color: palette.shu }]}>
              {currentItem.r}
            </Text>
          </View>
        )}
      </WashiCard>

      <View style={styles.navRow}>
        <SumiButton
          label={`← ${t.learn.back}`}
          tone="ghost"
          disabled={index === 0}
          onPress={() => setIndex((i) => Math.max(0, i - 1))}
          style={{ flex: 1 }}
        />
        {index + 1 < batch.length ? (
          <SumiButton
            label={`${t.learn.next} →`}
            tone="ink"
            onPress={() => setIndex((i) => i + 1)}
            style={{ flex: 1 }}
          />
        ) : (
          <SumiButton
            label={`${t.learn.quiz} →`}
            tone="shu"
            onPress={() => {
              setQuizQueue([...batch]);
              setQuizPhase('meaning');
              setInput('');
              setFeedback(null);
              setStage('quiz');
            }}
            style={{ flex: 1 }}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  topMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  intro: {
    fontSize: 13,
    lineHeight: 19,
  },
  studyHead: {
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  studyBig: {
    fontSize: 58,
    lineHeight: 68,
  },
  listenBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  studyMeaning: {
    fontSize: 19,
    marginTop: 4,
    marginBottom: 10,
  },
  kanjiExtra: {
    gap: 8,
  },
  readingsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  readingVal: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
  },
  navRow: {
    flexDirection: 'row',
    gap: 10,
  },
  centerBox: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  inputLine: {
    borderBottomWidth: 2,
    paddingVertical: 10,
    fontSize: 18,
    textAlign: 'center',
    marginTop: 6,
  },
  verdictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  doneTitle: {
    fontSize: 24,
    marginTop: 8,
  },
  doneSub: {
    fontSize: 13,
    marginTop: 6,
    lineHeight: 19,
  },
  doneBtns: {
    gap: 10,
    marginTop: 16,
  },
});
