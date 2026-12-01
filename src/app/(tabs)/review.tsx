import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import { deleteSrsCard, getSrsCards, reviewSrsCard } from '@/db/repositories';
import { SrsQuality, formatIntervalLabel } from '@/services/srs-scheduler';
import { speakJapanese } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';
import { SrsCardRecord } from '@/types/nihongo';

export default function ReviewScreen() {
  const isDark = useColorScheme() === 'dark';
  const ttsRate = useAppStore((s) => s.ttsRate);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const [mode, setMode] = useState<'due' | 'all'>('due');
  const [cards, setCards] = useState<SrsCardRecord[]>([]);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const list = await getSrsCards(mode === 'due');
      if (!active) return;
      setCards(list);
      setRevealed(false);
    })();
    return () => {
      active = false;
    };
  }, [mode, dataRevision]);

  const currentCard = cards[0] ?? null;

  const handleRate = async (quality: SrsQuality) => {
    if (!currentCard) return;
    await reviewSrsCard(currentCard, quality);
    setRevealed(false);
    bumpDataRevision();
  };

  const handleDelete = async (id: string) => {
    await deleteSrsCard(id);
    bumpDataRevision();
  };

  return (
    <View style={[styles.root, { backgroundColor: isDark ? '#020617' : '#F8FAFC' }]}>
      <View style={styles.modeRow}>
        {(
          [
            { key: 'due', label: 'Review Hari Ini (Due)' },
            { key: 'all', label: 'Semua Bookmark' },
          ] as const
        ).map((m) => {
          const active = mode === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() => setMode(m.key)}
              style={[
                styles.modeBtn,
                {
                  backgroundColor: active ? '#2563EB' : isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: active ? '#2563EB' : isDark ? '#1E293B' : '#CBD5E1',
                },
              ]}>
              <Text style={[styles.modeText, { color: active ? '#FFFFFF' : isDark ? '#CBD5E1' : '#334155' }]}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {mode === 'due' ? (
        <ScrollView contentContainerStyle={styles.studyContainer}>
          {!currentCard ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E2E8F0',
                },
              ]}>
              <Ionicons name="checkmark-circle" size={48} color="#22C55E" />
              <Text style={[styles.emptyTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                Tidak ada kartu due saat ini!
              </Text>
              <Text style={[styles.emptySub, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                Buka kalimat atau Kanji lalu tap ikon ⭐ Bookmark untuk menambah kata/kanji baru ke jadwal review harianmu.
              </Text>
            </View>
          ) : (
            <View style={styles.studyWrap}>
              <Text style={[styles.remainingText, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                Tersisa {cards.length} kartu untuk direview
              </Text>

              <View
                style={[
                  styles.flashcard,
                  {
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor: isDark ? '#1E293B' : '#E2E8F0',
                  },
                ]}>
                <View style={styles.cardHeader}>
                  <Text style={[styles.typeBadge, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                    {currentCard.itemType.toUpperCase()}
                  </Text>
                  <Pressable
                    onPress={() => speakJapanese(currentCard.frontText, ttsRate)}
                    style={[
                      styles.speakBtn,
                      { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' },
                    ]}>
                    <Ionicons name="volume-high" size={20} color="#2563EB" />
                  </Pressable>
                </View>

                <Text style={[styles.frontText, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                  {currentCard.frontText}
                </Text>

                {revealed ? (
                  <View
                    style={[
                      styles.backBox,
                      { borderTopColor: isDark ? '#1E293B' : '#E2E8F0' },
                    ]}>
                    <Text style={[styles.backReading, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                      {currentCard.back.reading}
                      {currentCard.back.romaji ? `  ·  ${currentCard.back.romaji}` : ''}
                    </Text>
                    <Text style={[styles.backMeaning, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                      {currentCard.back.meaningId}
                    </Text>
                    {currentCard.back.detailNote ? (
                      <Text style={[styles.backNote, { color: isDark ? '#94A3B8' : '#475569' }]}>
                        {currentCard.back.detailNote}
                      </Text>
                    ) : null}
                    {currentCard.back.exampleJapanese ? (
                      <Text style={[styles.backExample, { color: isDark ? '#CBD5E1' : '#334155' }]}>
                        Contoh: {currentCard.back.exampleJapanese}
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <Pressable
                    onPress={() => setRevealed(true)}
                    style={styles.revealBtn}>
                    <Text style={styles.revealBtnText}>Tampilkan Jawaban</Text>
                  </Pressable>
                )}
              </View>

              {revealed ? (
                <View style={styles.rateGrid}>
                  {(
                    [
                      { q: 'again', label: 'Ulangi', color: '#DC2626' },
                      { q: 'hard', label: 'Sulit', color: '#D97706' },
                      { q: 'good', label: 'Bagus', color: '#2563EB' },
                      { q: 'easy', label: 'Mudah', color: '#16A34A' },
                    ] as const
                  ).map((item) => (
                    <Pressable
                      key={item.q}
                      onPress={() => handleRate(item.q)}
                      style={[styles.rateBtn, { backgroundColor: item.color }]}>
                      <Text style={styles.rateLabel}>{item.label}</Text>
                      <Text style={styles.rateInterval}>
                        {formatIntervalLabel(currentCard, item.q)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          )}
        </ScrollView>
      ) : (
        <FlatList
          data={cards}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View
              style={[
                styles.bookmarkRow,
                {
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E2E8F0',
                },
              ]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.bmFront, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                  {item.frontText}  ·  <Text style={{ fontSize: 13 }}>{item.back.reading}</Text>
                </Text>
                <Text style={[styles.bmMeaning, { color: isDark ? '#94A3B8' : '#475569' }]}>
                  {item.back.meaningId}
                </Text>
              </View>
              <Pressable onPress={() => speakJapanese(item.frontText, ttsRate)} style={styles.bmBtn}>
                <Ionicons name="volume-medium" size={18} color="#2563EB" />
              </Pressable>
              <Pressable onPress={() => handleDelete(item.id)} style={styles.bmBtn}>
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyListBox}>
              <Text style={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                Belum ada bookmark kata atau kanji.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  modeRow: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 8,
    gap: 10,
  },
  modeBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  modeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  studyContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  studyWrap: {
    gap: 14,
  },
  remainingText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  flashcard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 20,
    gap: 16,
    minHeight: 230,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeBadge: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  speakBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frontText: {
    fontSize: 38,
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: 14,
  },
  revealBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  revealBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  backBox: {
    borderTopWidth: 1,
    paddingTop: 14,
    gap: 6,
  },
  backReading: {
    fontSize: 16,
    fontWeight: '700',
  },
  backMeaning: {
    fontSize: 19,
    fontWeight: '800',
  },
  backNote: {
    fontSize: 13,
    lineHeight: 18,
  },
  backExample: {
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 4,
  },
  rateGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  rateBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  rateLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  rateInterval: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  bookmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  bmFront: {
    fontSize: 17,
    fontWeight: '800',
  },
  bmMeaning: {
    fontSize: 13,
  },
  bmBtn: {
    padding: 6,
  },
  emptyListBox: {
    padding: 32,
    alignItems: 'center',
  },
});
