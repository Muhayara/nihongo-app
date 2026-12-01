import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MiniQuizModal } from '@/components/mini-quiz-modal';
import { SopSentenceView } from '@/components/sop-sentence-view';
import { MicroLabel, SumiButton, WashiCard } from '@/components/sumi/sumi-ui';
import { TokenDetailSheet } from '@/components/token-detail-sheet';
import { SOP_ROLE_CONFIG } from '@/constants/sop-colors';
import { SumiFonts } from '@/constants/sumi-theme';
import {
  getSentenceWithNeighbors,
  savePreference,
  upsertSrsCard,
} from '@/db/repositories';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { speakJapanese, stopSpeaking } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';
import { KanjiDetail, SentenceBreakdown, SentenceToken } from '@/types/nihongo';

export default function DissectSentenceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { palette, isDark } = useSumiTheme();

  const showFurigana = useAppStore((s) => s.showFurigana);
  const showRomaji = useAppStore((s) => s.showRomaji);
  const showSopColors = useAppStore((s) => s.showSopColors);
  const ttsRate = useAppStore((s) => s.ttsRate);
  const setPreferences = useAppStore((s) => s.setPreferences);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const [loading, setLoading] = useState(true);
  const [sentence, setSentence] = useState<SentenceBreakdown | null>(null);
  const [prevId, setPrevId] = useState<string | null>(null);
  const [nextId, setNextId] = useState<string | null>(null);
  const [selectedToken, setSelectedToken] = useState<SentenceToken | null>(null);
  const [showTranslation, setShowTranslation] = useState(true);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      setLoading(true);
      const data = await getSentenceWithNeighbors(id);
      if (!active) return;
      setSentence(data.sentence);
      setPrevId(data.prevId);
      setNextId(data.nextId);
      const firstMeaningful =
        data.sentence?.tokens.find((t) => t.pos !== 'PUNCTUATION') ?? null;
      setSelectedToken(firstMeaningful);
      setSavedBanner(null);
      setLoading(false);
    })();
    return () => {
      active = false;
      stopSpeaking();
    };
  }, [id]);

  const togglePref = async (
    prefKey: 'showFurigana' | 'showRomaji' | 'showSopColors',
    dbKey: 'show_furigana' | 'show_romaji' | 'show_sop_colors',
    currentVal: boolean
  ) => {
    const next = !currentVal;
    setPreferences({ [prefKey]: next });
    await savePreference(dbKey, String(next));
  };

  const toggleRate = async () => {
    const next: 0.75 | 1.0 = ttsRate === 1.0 ? 0.75 : 1.0;
    setPreferences({ ttsRate: next });
    await savePreference('tts_rate', String(next));
  };

  const handleBookmarkToken = async (token: SentenceToken) => {
    if (!sentence) return;
    const inserted = await upsertSrsCard(
      'token',
      `${token.surface}_${token.reading}`,
      token.surface,
      {
        reading: token.reading,
        romaji: token.romaji,
        meaningId: token.meaningId,
        detailNote: token.grammarNoteId,
        exampleJapanese: sentence.japanese,
      }
    );
    setSavedBanner(
      inserted
        ? `"${token.surface}" ditambahkan ke Bookmark Review!`
        : `"${token.surface}" sudah ada di Bookmark Review.`
    );
    bumpDataRevision();
  };

  const handleBookmarkKanji = async (kanji: KanjiDetail, exampleWord: string) => {
    const inserted = await upsertSrsCard('kanji', kanji.char, kanji.char, {
      reading: `On: ${kanji.onyomi} | Kun: ${kanji.kunyomi}`,
      meaningId: kanji.meaningId,
      exampleJapanese: exampleWord,
    });
    setSavedBanner(
      inserted
        ? `Kanji "${kanji.char}" ditambahkan ke Bookmark Review!`
        : `Kanji "${kanji.char}" sudah ada di Bookmark Review.`
    );
    bumpDataRevision();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.paper }]}>
        <ActivityIndicator size="large" color={palette.shu} />
      </View>
    );
  }

  if (!sentence) {
    return (
      <View style={[styles.center, { backgroundColor: palette.paper }]}>
        <Text style={{ color: palette.inkSoft }}>Kalimat tidak ditemukan.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.paper }]}>
      <Stack.Screen options={{ title: sentence.lessonRef || 'Bedah Kalimat' }} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.toggleBar}>
          <Pressable
            onPress={() => togglePref('showFurigana', 'show_furigana', showFurigana)}
            style={[
              styles.toggleChip,
              {
                borderColor: showFurigana ? palette.ai : palette.inkLine,
                backgroundColor: showFurigana ? palette.paper2 : 'transparent',
              },
            ]}>
            <Text style={[styles.toggleText, { color: showFurigana ? palette.ai : palette.inkFaint }]}>
              あ Furigana {showFurigana ? 'ON' : 'OFF'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => togglePref('showRomaji', 'show_romaji', showRomaji)}
            style={[
              styles.toggleChip,
              {
                borderColor: showRomaji ? palette.ai : palette.inkLine,
                backgroundColor: showRomaji ? palette.paper2 : 'transparent',
              },
            ]}>
            <Text style={[styles.toggleText, { color: showRomaji ? palette.ai : palette.inkFaint }]}>
              Aa Romaji {showRomaji ? 'ON' : 'OFF'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => togglePref('showSopColors', 'show_sop_colors', showSopColors)}
            style={[
              styles.toggleChip,
              {
                borderColor: showSopColors ? palette.shu : palette.inkLine,
                backgroundColor: showSopColors ? palette.paper2 : 'transparent',
              },
            ]}>
            <Text style={[styles.toggleText, { color: showSopColors ? palette.shu : palette.inkFaint }]}>
              S-O-P {showSopColors ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
        </View>

        <WashiCard>
          <View style={styles.cardTopRow}>
            <MicroLabel>
              {sentence.speaker ? `Pembicara: ${sentence.speaker}` : sentence.lessonRef}
            </MicroLabel>
            <View style={styles.audioControls}>
              <Pressable
                onPress={toggleRate}
                style={[styles.rateBtn, { borderColor: palette.inkLine }]}>
                <Text style={{ color: palette.inkSoft, fontSize: 11, fontWeight: '700' }}>
                  {ttsRate === 0.75 ? '🐢 0.75x' : '1.0x'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => speakJapanese(sentence.japanese, ttsRate)}
                style={[styles.speakSentenceBtn, { backgroundColor: palette.ink }]}>
                <Text style={{ color: palette.paper, fontSize: 12, fontWeight: '700' }}>
                  🔊 Dengar
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={{ marginTop: 12 }}>
            <SopSentenceView
              sentence={sentence}
              selectedTokenId={selectedToken?.id ?? null}
              onSelectToken={(t) => {
                setSelectedToken(t);
                setSavedBanner(null);
              }}
              showFurigana={showFurigana}
              showRomaji={showRomaji}
              showSopColors={showSopColors}
            />
          </View>

          {showSopColors ? (
            <View style={styles.legendRow}>
              {(['TOPIC_SUBJECT', 'OBJECT', 'ADVERBIAL_TIME', 'PREDICATE'] as const).map(
                (role) => {
                  const cfg = SOP_ROLE_CONFIG[role];
                  return (
                    <View key={role} style={styles.legendItem}>
                      <View
                        style={[
                          styles.legendDot,
                          { backgroundColor: isDark ? cfg.darkText : cfg.lightText },
                        ]}
                      />
                      <Text style={{ color: palette.inkFaint, fontSize: 11 }}>
                        {cfg.labelId}
                      </Text>
                    </View>
                  );
                }
              )}
            </View>
          ) : null}

          <Pressable
            onPress={() => setShowTranslation((v) => !v)}
            style={[
              styles.translationBox,
              { backgroundColor: palette.paper, borderColor: palette.inkLine },
            ]}>
            <View style={styles.transHeader}>
              <MicroLabel>Arti Bahasa Indonesia</MicroLabel>
              <Text style={{ color: palette.inkFaint, fontSize: 11 }}>
                {showTranslation ? 'Sembunyikan' : 'Tampilkan'}
              </Text>
            </View>
            {showTranslation ? (
              <>
                <Text style={[styles.transText, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
                  {sentence.translationId}
                </Text>
                {sentence.literalNote ? (
                  <Text style={[styles.literalText, { color: palette.inkSoft }]}>
                    Pola: {sentence.literalNote}
                  </Text>
                ) : null}
              </>
            ) : (
              <Text style={{ color: palette.inkFaint, fontSize: 12, fontStyle: 'italic' }}>
                Tap untuk lihat terjemahan...
              </Text>
            )}
          </Pressable>
        </WashiCard>

        <TokenDetailSheet
          token={selectedToken}
          ttsRate={ttsRate}
          onSpeakWord={(text) => speakJapanese(text, ttsRate)}
          onBookmarkToken={handleBookmarkToken}
          onBookmarkKanji={handleBookmarkKanji}
          savedBadgeText={savedBanner}
        />
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { backgroundColor: palette.paper2, borderTopColor: palette.inkLine },
        ]}>
        <Pressable
          disabled={!prevId}
          onPress={() => prevId && router.replace(`/dissect/${prevId}`)}
          style={[styles.navBtn, !prevId && styles.navBtnDisabled]}>
          <Text style={{ color: prevId ? palette.ink : palette.inkFaint, fontWeight: '700' }}>
            ‹ Sblm
          </Text>
        </Pressable>

        <SumiButton
          label="⚡ Latihan Cepat"
          tone="shu"
          onPress={() => setQuizOpen(true)}
          style={{ flex: 1, paddingVertical: 10 }}
        />

        <Pressable
          disabled={!nextId}
          onPress={() => nextId && router.replace(`/dissect/${nextId}`)}
          style={[styles.navBtn, !nextId && styles.navBtnDisabled]}>
          <Text style={{ color: nextId ? palette.ink : palette.inkFaint, fontWeight: '700' }}>
            Lanjut ›
          </Text>
        </Pressable>
      </View>

      <MiniQuizModal
        visible={quizOpen}
        sentence={sentence}
        onClose={() => setQuizOpen(false)}
        onQuizCompleted={bumpDataRevision}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 24 },
  toggleBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toggleChip: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  toggleText: { fontSize: 11, fontWeight: '700' },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  audioControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rateBtn: { borderWidth: 1, borderRadius: 2, paddingHorizontal: 8, paddingVertical: 5 },
  speakSentenceBtn: { borderRadius: 2, paddingHorizontal: 10, paddingVertical: 5 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 99 },
  translationBox: {
    borderWidth: 1,
    borderRadius: 2,
    padding: 12,
    gap: 4,
    marginTop: 12,
  },
  transHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  transText: { fontSize: 15, lineHeight: 21 },
  literalText: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  navBtn: { paddingVertical: 8, paddingHorizontal: 10 },
  navBtnDisabled: { opacity: 0.35 },
});
