import { Link, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toHiragana } from 'wanakana';

import {
  HankoStamp,
  MicroLabel,
  StageBadge,
  SumiButton,
  SumiTopBar,
  WashiCard,
} from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { getSumiDataset } from '@/data/sumi-dataset';
import { deleteSrsCard, getSrsCards, reviewSrsCard } from '@/db/repositories';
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
import { formatIntervalLabel, SrsQuality } from '@/services/srs-scheduler';
import { speakJapanese } from '@/services/tts-service';
import {
  dueKeys,
  Grade,
  humanInterval,
  previewIntervals,
  Rating,
} from '@/srs/fsrs-engine';
import { useAppStore } from '@/store/use-app-store';
import { SrsCardRecord } from '@/types/nihongo';
import { ItemKey } from '@/types/sumi';

export default function SumiReviewScreen() {
  const { palette, lang, t } = useSumiTheme();
  const router = useRouter();
  const data = useMemo(() => getSumiDataset(), []);

  const cards = useAppStore((s) => s.cards);
  const sumiSettings = useAppStore((s) => s.sumiSettings);
  const answerSumiCard = useAppStore((s) => s.answerSumiCard);
  const ttsRate = useAppStore((s) => s.ttsRate);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const [section, setSection] = useState<'fsrs' | 'bookmarks'>('fsrs');

  // --- FSRS Session State ---
  const dueList = useMemo(() => dueKeys(cards) as ItemKey[], [cards]);
  const [queue, setQueue] = useState<ItemKey[]>([]);
  const [phase, setPhase] = useState<'meaning' | 'reading'>('meaning');
  const [input, setInput] = useState('');
  const [checked, setChecked] = useState<{
    ok: boolean;
    verdict: 'exact' | 'close' | 'wrong';
    note?: string;
  } | null>(null);
  const [flashRevealed, setFlashRevealed] = useState(false);
  const [mistakesMap, setMistakesMap] = useState<Record<string, boolean>>({});
  const [sessionCount, setSessionCount] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);

  useEffect(() => {
    if (queue.length === 0 && dueList.length > 0 && sessionCount === 0) {
      setQueue(dueList.slice(0, 30));
    }
  }, [dueList, queue.length, sessionCount]);

  // --- Bookmark SRS State ---
  const [bmCards, setBmCards] = useState<SrsCardRecord[]>([]);
  const [bmRevealed, setBmRevealed] = useState(false);

  useEffect(() => {
    let active = true;
    getSrsCards(false).then((list) => {
      if (active) setBmCards(list);
    });
    return () => {
      active = false;
    };
  }, [dataRevision]);

  const currentKey = queue[0];
  const currentItem = currentKey
    ? currentKey.startsWith('k:')
      ? data.kanjiByChar.get(currentKey.slice(2))
      : data.vocabById.get(currentKey.slice(2))
    : undefined;
  const currentRec = currentKey ? cards[currentKey] : undefined;
  const isKanji = Boolean(currentItem && 'c' in currentItem);

  const displayChar = currentItem
    ? 'c' in currentItem
      ? currentItem.c
      : currentItem.w
    : '';

  const acceptedMeanings = useMemo(
    () => (currentItem ? meaningVariants(meaningsOf(currentItem)) : []),
    [currentItem]
  );
  const acceptedReadings = useMemo(() => {
    if (!currentItem) return [];
    return 'c' in currentItem
      ? kanjiReadings(currentItem)
      : vocabReadings(currentItem);
  }, [currentItem]);

  const handleCheckTyped = () => {
    if (!currentItem || checked) return;
    if (phase === 'meaning') {
      const verdict = checkMeaning(input, acceptedMeanings);
      const readingVerdict = checkReading(input, acceptedReadings);
      if (verdict === 'wrong' && readingVerdict === 'exact') {
        setChecked({ ok: false, verdict: 'wrong', note: t.review.wantMeaning });
        return;
      }
      setChecked({
        ok: verdict !== 'wrong',
        verdict,
        note: verdict === 'close' ? `${t.review.closeNote} ${meaningsOf(currentItem)[0]}` : undefined,
      });
    } else {
      const verdict = checkReading(input, acceptedReadings);
      setChecked({ ok: verdict === 'exact', verdict });
      if (sumiSettings.autoAudio && displayChar) {
        speakJapanese(displayChar, ttsRate);
      }
    }
  };

  const handleAdvanceTyped = () => {
    if (!currentKey || !checked) return;
    const ok = checked.ok;
    if (!ok) {
      setMistakesMap((m) => ({ ...m, [currentKey]: true }));
    }

    if (phase === 'meaning') {
      setPhase('reading');
      setInput('');
      setChecked(null);
      return;
    }

    // Completed both meaning and reading for this card
    const hadMistake = Boolean(mistakesMap[currentKey]) || !ok;
    const rating: Grade = hadMistake ? Rating.Again : Rating.Good;
    answerSumiCard(currentKey, rating, !hadMistake);
    setSessionCount((c) => c + 1);
    if (!hadMistake) {
      setSessionCorrect((c) => c + 1);
    }

    setQueue((prev) => {
      const rest = prev.slice(1);
      return hadMistake ? [...rest, currentKey] : rest;
    });
    setPhase('meaning');
    setInput('');
    setChecked(null);
  };

  const handleFlashGrade = (rating: Grade) => {
    if (!currentKey) return;
    const ok = rating !== Rating.Again;
    answerSumiCard(currentKey, rating, ok);
    setSessionCount((c) => c + 1);
    if (ok) setSessionCorrect((c) => c + 1);
    setQueue((prev) => {
      const rest = prev.slice(1);
      return rating === Rating.Again ? [...rest, currentKey] : rest;
    });
    setFlashRevealed(false);
  };

  const handleReadingTextChange = (txt: string) => {
    if (phase === 'reading') {
      setInput(toHiragana(txt, { IMEMode: true }));
    } else {
      setInput(txt);
    }
  };

  const dueBookmarks = useMemo(
    () => bmCards.filter((c) => c.dueAt <= Date.now()),
    [bmCards]
  );
  const activeBookmark = dueBookmarks[0] ?? null;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.root, { backgroundColor: palette.paper }]}>
      <SumiTopBar title={t.review.title} />

      <View style={[styles.subTabRow, { borderBottomColor: palette.inkLine }]}>
        <Pressable
          onPress={() => setSection('fsrs')}
          style={[
            styles.subTab,
            {
              borderColor: section === 'fsrs' ? palette.shu : palette.inkLine,
              backgroundColor: section === 'fsrs' ? palette.shu : 'transparent',
            },
          ]}>
          <Text
            style={[
              styles.subTabText,
              { color: section === 'fsrs' ? palette.paper : palette.inkSoft },
            ]}>
            墨 FSRS ({dueList.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setSection('bookmarks')}
          style={[
            styles.subTab,
            {
              borderColor: section === 'bookmarks' ? palette.ai : palette.inkLine,
              backgroundColor: section === 'bookmarks' ? palette.ai : 'transparent',
            },
          ]}>
          <Text
            style={[
              styles.subTabText,
              { color: section === 'bookmarks' ? palette.paper : palette.inkSoft },
            ]}>
            文 {t.review.sentenceBookmarks} ({dueBookmarks.length}/{bmCards.length})
          </Text>
        </Pressable>
      </View>

      {section === 'fsrs' ? (
        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled">
          {!currentItem || !currentRec ? (
            <WashiCard watermark="花">
              <MicroLabel>{t.review.done}</MicroLabel>
              <Text
                style={[
                  styles.doneTitle,
                  { color: palette.ink, fontFamily: SumiFonts.minchoBold },
                ]}>
                {sessionCount > 0 ? t.review.done : t.review.nothing}
              </Text>
              {sessionCount > 0 ? (
                <Text style={[styles.doneSub, { color: palette.inkSoft }]}>
                  {sessionCount} {t.review.reviewed} ·{' '}
                  {Math.round((sessionCorrect / sessionCount) * 100)}% {t.review.accuracy}
                </Text>
              ) : (
                <Text style={[styles.doneSub, { color: palette.inkSoft }]}>
                  {t.home.allCaught}
                </Text>
              )}
              <View style={styles.doneBtns}>
                <SumiButton
                  label={t.home.startLessons}
                  tone="shu"
                  onPress={() => router.push('/learn')}
                />
                <SumiButton
                  label={t.review.home}
                  tone="ghost"
                  onPress={() => router.push('/(tabs)')}
                />
              </View>
            </WashiCard>
          ) : (
            <View style={styles.sessionWrap}>
              <View style={styles.metaRow}>
                <MicroLabel>
                  {`${queue.length} ${t.review.left} · ${sumiSettings.reviewMode === 'typed' ? t.settings.typed : t.settings.flash}`}
                </MicroLabel>
                <StageBadge card={currentRec} />
              </View>

              <WashiCard watermark={isKanji ? displayChar : '語'}>
                <View style={styles.promptCenter}>
                  <MicroLabel>
                    {isKanji ? `${t.item.kanji} · N${currentItem.lv}` : `${t.item.vocab} · N${currentItem.lv}`}
                  </MicroLabel>
                  <Pressable onPress={() => speakJapanese(displayChar, ttsRate)}>
                    <Text
                      style={[
                        styles.promptChar,
                        { color: palette.ink, fontFamily: SumiFonts.kyokasho },
                      ]}>
                      {displayChar}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => speakJapanese(displayChar, ttsRate)}
                    style={[styles.audioPill, { borderColor: palette.inkLine }]}>
                    <Text style={{ color: palette.inkSoft, fontSize: 12 }}>
                      🔊 {t.item.listen}
                    </Text>
                  </Pressable>
                </View>

                {sumiSettings.reviewMode === 'typed' ? (
                  <View style={styles.typedBox}>
                    <MicroLabel>
                      {phase === 'meaning' ? t.review.meaningQ : t.review.readingQ}
                    </MicroLabel>
                    <TextInput
                      value={input}
                      onChangeText={handleReadingTextChange}
                      editable={!checked}
                      autoCapitalize="none"
                      autoCorrect={false}
                      onSubmitEditing={handleCheckTyped}
                      placeholder={
                        phase === 'meaning' ? t.review.typeMeaning : t.review.typeReading
                      }
                      placeholderTextColor={palette.inkFaint}
                      style={[
                        styles.answerInput,
                        {
                          color: palette.ink,
                          borderBottomColor: checked
                            ? checked.ok
                              ? palette.matcha
                              : palette.shu
                            : palette.inkLine,
                        },
                      ]}
                    />

                    {!checked ? (
                      <SumiButton
                        label={t.review.check}
                        tone="ink"
                        onPress={handleCheckTyped}
                        disabled={!input.trim()}
                      />
                    ) : (
                      <View style={styles.feedbackBox}>
                        <View style={styles.verdictRow}>
                          <HankoStamp
                            text={checked.ok ? '○' : '×'}
                            tone={checked.ok ? 'matcha' : 'shu'}
                          />
                          <Text
                            style={[
                              styles.verdictText,
                              {
                                color: checked.ok ? palette.matcha : palette.shu,
                                fontFamily: SumiFonts.sansBold,
                              },
                            ]}>
                            {checked.ok
                              ? checked.verdict === 'close'
                                ? t.review.accepted
                                : t.review.correct
                              : t.review.wrong}
                          </Text>
                        </View>
                        {checked.note ? (
                          <Text style={[styles.noteText, { color: palette.inkSoft }]}>
                            {checked.note}
                          </Text>
                        ) : null}
                        <Text style={[styles.answerReveal, { color: palette.ink }]}>
                          {t.review.answerWas}:{' '}
                          {phase === 'meaning'
                            ? meaningsOf(currentItem).slice(0, 3).join(', ')
                            : 'c' in currentItem
                            ? [...currentItem.on, ...currentItem.kun.map(kunPlain)].join(' · ')
                            : currentItem.r}
                        </Text>

                        <View style={styles.dualRow}>
                          <SumiButton
                            label={`${t.review.continue} →`}
                            tone="shu"
                            onPress={handleAdvanceTyped}
                            style={{ flex: 1 }}
                          />
                          <Link
                            href={
                              isKanji
                                ? `/kanji/${(currentItem as { c: string }).c}`
                                : `/word/${(currentItem as { id: string }).id}`
                            }
                            asChild>
                            <Pressable
                              style={[styles.infoBtn, { borderColor: palette.inkLine }]}>
                              <Text style={{ color: palette.inkSoft, fontSize: 12, fontWeight: '700' }}>
                                {t.review.info}
                              </Text>
                            </Pressable>
                          </Link>
                        </View>
                      </View>
                    )}
                  </View>
                ) : (
                  <View style={styles.flashBox}>
                    {!flashRevealed ? (
                      <>
                        <Text style={[styles.flashHint, { color: palette.inkFaint }]}>
                          {t.review.flashHint}
                        </Text>
                        <SumiButton
                          label={t.review.show}
                          tone="ink"
                          onPress={() => {
                            setFlashRevealed(true);
                            if (sumiSettings.autoAudio) {
                              speakJapanese(displayChar, ttsRate);
                            }
                          }}
                        />
                      </>
                    ) : (
                      <>
                        <View style={[styles.revealDivider, { borderTopColor: palette.inkLine }]}>
                          <Text style={[styles.revealMeaning, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
                            {meaningsOf(currentItem).slice(0, 3).join(', ')}
                          </Text>
                          <Text style={[styles.revealReading, { color: palette.shu }]}>
                            {'c' in currentItem
                              ? [...currentItem.on, ...currentItem.kun.map(kunPlain)].join(' · ')
                              : currentItem.r}
                          </Text>
                        </View>

                        <View style={styles.gradeGrid}>
                          {(
                            [
                              { g: Rating.Again as Grade, label: t.review.again, bg: palette.shu },
                              { g: Rating.Hard as Grade, label: t.review.hard, bg: palette.kin },
                              { g: Rating.Good as Grade, label: t.review.good, bg: palette.ai },
                              { g: Rating.Easy as Grade, label: t.review.easy, bg: palette.matcha },
                            ] as const
                          ).map((item) => {
                            const dueMap = previewIntervals(currentRec);
                            const ivl = humanInterval(dueMap[item.g] - Date.now(), lang);
                            return (
                              <Pressable
                                key={item.label}
                                onPress={() => handleFlashGrade(item.g)}
                                style={[styles.gradeBtn, { backgroundColor: item.bg }]}>
                                <Text style={[styles.gradeLabel, { color: palette.paper }]}>
                                  {item.label}
                                </Text>
                                <Text style={[styles.gradeIvl, { color: palette.paper }]}>
                                  {ivl}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </>
                    )}
                  </View>
                )}
              </WashiCard>
            </View>
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
          {activeBookmark ? (
            <WashiCard watermark="文">
              <MicroLabel>{`${dueBookmarks.length} DUE · ${activeBookmark.itemType.toUpperCase()}`}</MicroLabel>
              <Pressable onPress={() => speakJapanese(activeBookmark.frontText, ttsRate)}>
                <Text
                  style={[
                    styles.promptChar,
                    { color: palette.ink, fontFamily: SumiFonts.kyokasho, textAlign: 'center', marginVertical: 14 },
                  ]}>
                  {activeBookmark.frontText}
                </Text>
              </Pressable>

              {!bmRevealed ? (
                <SumiButton
                  label={t.review.show}
                  tone="ink"
                  onPress={() => setBmRevealed(true)}
                />
              ) : (
                <View style={[styles.revealDivider, { borderTopColor: palette.inkLine }]}>
                  <Text style={[styles.revealReading, { color: palette.shu }]}>
                    {activeBookmark.back.reading}
                    {activeBookmark.back.romaji ? ` · ${activeBookmark.back.romaji}` : ''}
                  </Text>
                  <Text style={[styles.revealMeaning, { color: palette.ink }]}>
                    {activeBookmark.back.meaningId}
                  </Text>
                  {activeBookmark.back.detailNote ? (
                    <Text style={{ color: palette.inkSoft, fontSize: 12, lineHeight: 18 }}>
                      {activeBookmark.back.detailNote}
                    </Text>
                  ) : null}
                  <View style={styles.gradeGrid}>
                    {(
                      [
                        { q: 'again' as SrsQuality, label: t.review.again, bg: palette.shu },
                        { q: 'hard' as SrsQuality, label: t.review.hard, bg: palette.kin },
                        { q: 'good' as SrsQuality, label: t.review.good, bg: palette.ai },
                        { q: 'easy' as SrsQuality, label: t.review.easy, bg: palette.matcha },
                      ] as const
                    ).map((b) => (
                      <Pressable
                        key={b.q}
                        onPress={async () => {
                          await reviewSrsCard(activeBookmark, b.q);
                          setBmRevealed(false);
                          bumpDataRevision();
                        }}
                        style={[styles.gradeBtn, { backgroundColor: b.bg }]}>
                        <Text style={[styles.gradeLabel, { color: palette.paper }]}>{b.label}</Text>
                        <Text style={[styles.gradeIvl, { color: palette.paper }]}>
                          {formatIntervalLabel(activeBookmark, b.q)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
            </WashiCard>
          ) : (
            <WashiCard>
              <Text style={{ color: palette.inkSoft, fontSize: 13, textAlign: 'center' }}>
                {bmCards.length === 0
                  ? 'Belum ada bookmark kata/kanji dari layar Bedah Kalimat.'
                  : 'Semua bookmark kalimat sudah selesai direview hari ini.'}
              </Text>
            </WashiCard>
          )}

          {bmCards.length > 0 ? (
            <View style={{ marginTop: 14, gap: 8 }}>
              <MicroLabel>{`SEMUA BOOKMARK (${bmCards.length})`}</MicroLabel>
              <FlatList
                scrollEnabled={false}
                data={bmCards}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ gap: 8 }}
                renderItem={({ item }) => (
                  <View
                    style={[
                      styles.bmRow,
                      { backgroundColor: palette.paper2, borderColor: palette.inkLine },
                    ]}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: palette.ink, fontSize: 16, fontWeight: '700' }}>
                        {item.frontText} · {item.back.reading}
                      </Text>
                      <Text style={{ color: palette.inkSoft, fontSize: 12 }}>
                        {item.back.meaningId}
                      </Text>
                    </View>
                    <Pressable
                      onPress={async () => {
                        await deleteSrsCard(item.id);
                        bumpDataRevision();
                      }}>
                      <Text style={{ color: palette.shu, fontSize: 12, fontWeight: '700' }}>
                        ✕
                      </Text>
                    </Pressable>
                  </View>
                )}
              />
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  subTabRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    borderBottomWidth: 1,
  },
  subTab: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 2,
    paddingVertical: 8,
    alignItems: 'center',
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  doneTitle: {
    fontSize: 24,
    marginTop: 8,
  },
  doneSub: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 19,
  },
  doneBtns: {
    gap: 8,
    marginTop: 14,
  },
  sessionWrap: {
    gap: 10,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  promptCenter: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  promptChar: {
    fontSize: 56,
    lineHeight: 66,
  },
  audioPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  typedBox: {
    gap: 12,
    marginTop: 10,
  },
  answerInput: {
    borderBottomWidth: 2,
    paddingVertical: 10,
    fontSize: 18,
    textAlign: 'center',
  },
  feedbackBox: {
    gap: 8,
  },
  verdictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  verdictText: {
    fontSize: 15,
  },
  noteText: {
    fontSize: 12,
  },
  answerReveal: {
    fontSize: 14,
    fontWeight: '600',
  },
  dualRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  infoBtn: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  flashBox: {
    gap: 12,
    marginTop: 10,
  },
  flashHint: {
    fontSize: 12,
    textAlign: 'center',
  },
  revealDivider: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 6,
  },
  revealMeaning: {
    fontSize: 18,
  },
  revealReading: {
    fontSize: 14,
    fontWeight: '700',
  },
  gradeGrid: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  gradeBtn: {
    flex: 1,
    borderRadius: 2,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  gradeLabel: {
    fontSize: 12,
    fontWeight: '800',
  },
  gradeIvl: {
    fontSize: 10,
    opacity: 0.9,
  },
  bmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 2,
    padding: 12,
    gap: 10,
  },
});
