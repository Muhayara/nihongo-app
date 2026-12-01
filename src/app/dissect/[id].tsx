import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import { MiniQuizModal } from '@/components/mini-quiz-modal';
import { SopSentenceView } from '@/components/sop-sentence-view';
import { TokenDetailSheet } from '@/components/token-detail-sheet';
import { SOP_ROLE_CONFIG } from '@/constants/sop-colors';
import {
  getSentenceWithNeighbors,
  savePreference,
  upsertSrsCard,
} from '@/db/repositories';
import { speakJapanese, stopSpeaking } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';
import { KanjiDetail, SentenceBreakdown, SentenceToken } from '@/types/nihongo';

export default function DissectSentenceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const isDark = useColorScheme() === 'dark';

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
        ? `"${token.surface}" ditambahkan ke Review Deck!`
        : `"${token.surface}" sudah ada di Review Deck.`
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
        ? `Kanji "${kanji.char}" ditambahkan ke Review Deck!`
        : `Kanji "${kanji.char}" sudah ada di Review Deck.`
    );
    bumpDataRevision();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: isDark ? '#020617' : '#F8FAFC' }]}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  if (!sentence) {
    return (
      <View style={[styles.center, { backgroundColor: isDark ? '#020617' : '#F8FAFC' }]}>
        <Text style={{ color: isDark ? '#E2E8F0' : '#334155' }}>Kalimat tidak ditemukan.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: isDark ? '#020617' : '#F8FAFC' }]}>
      <Stack.Screen options={{ title: sentence.lessonRef || 'Bedah Kalimat' }} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Quick Toggles */}
        <View style={styles.toggleBar}>
          <Pressable
            onPress={() => togglePref('showFurigana', 'show_furigana', showFurigana)}
            style={[
              styles.toggleChip,
              {
                backgroundColor: showFurigana
                  ? isDark
                    ? '#1E3A8A'
                    : '#DBEAFE'
                  : isDark
                  ? '#1E293B'
                  : '#FFFFFF',
                borderColor: isDark ? '#334155' : '#CBD5E1',
              },
            ]}>
            <Text
              style={[
                styles.toggleText,
                { color: showFurigana ? (isDark ? '#93C5FD' : '#1D4ED8') : isDark ? '#94A3B8' : '#64748B' },
              ]}>
              あ Furigana {showFurigana ? 'ON' : 'OFF'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => togglePref('showRomaji', 'show_romaji', showRomaji)}
            style={[
              styles.toggleChip,
              {
                backgroundColor: showRomaji
                  ? isDark
                    ? '#1E3A8A'
                    : '#DBEAFE'
                  : isDark
                  ? '#1E293B'
                  : '#FFFFFF',
                borderColor: isDark ? '#334155' : '#CBD5E1',
              },
            ]}>
            <Text
              style={[
                styles.toggleText,
                { color: showRomaji ? (isDark ? '#93C5FD' : '#1D4ED8') : isDark ? '#94A3B8' : '#64748B' },
              ]}>
              Aa Romaji {showRomaji ? 'ON' : 'OFF'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => togglePref('showSopColors', 'show_sop_colors', showSopColors)}
            style={[
              styles.toggleChip,
              {
                backgroundColor: showSopColors
                  ? isDark
                    ? '#1E3A8A'
                    : '#DBEAFE'
                  : isDark
                  ? '#1E293B'
                  : '#FFFFFF',
                borderColor: isDark ? '#334155' : '#CBD5E1',
              },
            ]}>
            <Text
              style={[
                styles.toggleText,
                { color: showSopColors ? (isDark ? '#93C5FD' : '#1D4ED8') : isDark ? '#94A3B8' : '#64748B' },
              ]}>
              S-O-P {showSopColors ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
        </View>

        {/* Main Sentence Card */}
        <View
          style={[
            styles.sentenceCard,
            {
              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
              borderColor: isDark ? '#1E293B' : '#E2E8F0',
            },
          ]}>
          <View style={styles.cardTopRow}>
            <Text style={[styles.refLabel, { color: isDark ? '#94A3B8' : '#64748B' }]}>
              {sentence.speaker ? `Pembicara: ${sentence.speaker}` : sentence.lessonRef}
            </Text>
            <View style={styles.audioControls}>
              <Pressable
                onPress={toggleRate}
                style={[
                  styles.rateBtn,
                  { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                ]}>
                <Text style={[styles.rateText, { color: isDark ? '#E2E8F0' : '#334155' }]}>
                  {ttsRate === 0.75 ? '🐢 0.75x' : '1.0x'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => speakJapanese(sentence.japanese, ttsRate)}
                style={styles.speakSentenceBtn}>
                <Ionicons name="volume-high" size={16} color="#FFFFFF" />
                <Text style={styles.speakSentenceText}>Dengar</Text>
              </Pressable>
            </View>
          </View>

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

          {/* S-O-P Legend */}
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
                          { backgroundColor: isDark ? cfg.darkBorder : cfg.lightBorder },
                        ]}
                      />
                      <Text style={[styles.legendText, { color: isDark ? '#94A3B8' : '#64748B' }]}>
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
              {
                backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                borderColor: isDark ? '#334155' : '#E2E8F0',
              },
            ]}>
            <View style={styles.transHeader}>
              <Text style={[styles.transLabel, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                Arti Bahasa Indonesia
              </Text>
              <Ionicons
                name={showTranslation ? 'eye-outline' : 'eye-off-outline'}
                size={16}
                color={isDark ? '#94A3B8' : '#64748B'}
              />
            </View>
            {showTranslation ? (
              <>
                <Text style={[styles.transText, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                  {sentence.translationId}
                </Text>
                {sentence.literalNote ? (
                  <Text style={[styles.literalText, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                    Pola: {sentence.literalNote}
                  </Text>
                ) : null}
              </>
            ) : (
              <Text style={[styles.hiddenHint, { color: isDark ? '#64748B' : '#94A3B8' }]}>
                Tap untuk lihat terjemahan...
              </Text>
            )}
          </Pressable>
        </View>

        {/* Token Detail Card */}
        <TokenDetailSheet
          token={selectedToken}
          ttsRate={ttsRate}
          onSpeakWord={(text) => speakJapanese(text, ttsRate)}
          onBookmarkToken={handleBookmarkToken}
          onBookmarkKanji={handleBookmarkKanji}
          savedBadgeText={savedBanner}
        />
      </ScrollView>

      {/* Bottom Action Bar */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            borderTopColor: isDark ? '#1E293B' : '#E2E8F0',
          },
        ]}>
        <Pressable
          disabled={!prevId}
          onPress={() => prevId && router.replace(`/dissect/${prevId}`)}
          style={[styles.navBtn, !prevId && styles.navBtnDisabled]}>
          <Ionicons
            name="chevron-back"
            size={18}
            color={prevId ? (isDark ? '#E2E8F0' : '#0F172A') : '#64748B'}
          />
          <Text
            style={[
              styles.navBtnText,
              { color: prevId ? (isDark ? '#E2E8F0' : '#0F172A') : '#64748B' },
            ]}>
            Sblm
          </Text>
        </Pressable>

        <Pressable onPress={() => setQuizOpen(true)} style={styles.quizBtn}>
          <Ionicons name="flash" size={16} color="#FFFFFF" />
          <Text style={styles.quizBtnText}>Latihan Cepat</Text>
        </Pressable>

        <Pressable
          disabled={!nextId}
          onPress={() => nextId && router.replace(`/dissect/${nextId}`)}
          style={[styles.navBtn, !nextId && styles.navBtnDisabled]}>
          <Text
            style={[
              styles.navBtnText,
              { color: nextId ? (isDark ? '#E2E8F0' : '#0F172A') : '#64748B' },
            ]}>
            Lanjut
          </Text>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={nextId ? (isDark ? '#E2E8F0' : '#0F172A') : '#64748B'}
          />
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
  root: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 24,
  },
  toggleBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toggleChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sentenceCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 14,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  refLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  audioControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rateBtn: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  rateText: {
    fontSize: 12,
    fontWeight: '700',
  },
  speakSentenceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  speakSentenceText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 99,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
  },
  translationBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  transHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  transLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  transText: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  literalText: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  hiddenHint: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  quizBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#16A34A',
    borderRadius: 12,
    paddingVertical: 11,
  },
  quizBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
