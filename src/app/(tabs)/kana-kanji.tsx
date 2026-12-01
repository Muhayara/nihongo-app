import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';

import {
  getKanaList,
  getKanjiN5List,
  getSentencesContainingText,
  updateKanaMastery,
  updateKanjiMastery,
  upsertSrsCard,
} from '@/db/repositories';
import { speakJapanese } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';
import { KanaItem, KanjiN5Item, SentenceBreakdown } from '@/types/nihongo';

type SubTab = 'kanji' | 'katakana' | 'hiragana';

const MASTERY_LABELS: Record<0 | 1 | 2, { text: string; bg: string; fg: string }> = {
  0: { text: 'Belum', bg: '#E2E8F0', fg: '#475569' },
  1: { text: 'Belajar', bg: '#FEF3C7', fg: '#B45309' },
  2: { text: 'Hafal', bg: '#DCFCE7', fg: '#15803D' },
};

export default function KanaKanjiScreen() {
  const isDark = useColorScheme() === 'dark';
  const ttsRate = useAppStore((s) => s.ttsRate);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const [tab, setTab] = useState<SubTab>('kanji');
  const [search, setSearch] = useState('');
  const [kanjiList, setKanjiList] = useState<KanjiN5Item[]>([]);
  const [kanaList, setKanaList] = useState<KanaItem[]>([]);

  const [selectedKanji, setSelectedKanji] = useState<KanjiN5Item | null>(null);
  const [relatedSentences, setRelatedSentences] = useState<SentenceBreakdown[]>([]);
  const [selectedKana, setSelectedKana] = useState<KanaItem | null>(null);
  const [kanaSubtypeFilter, setKanaSubtypeFilter] = useState<string>('all');

  useEffect(() => {
    let active = true;
    (async () => {
      const [kj, kn] = await Promise.all([getKanjiN5List(), getKanaList()]);
      if (!active) return;
      setKanjiList(kj);
      setKanaList(kn);
    })();
    return () => {
      active = false;
    };
  }, [dataRevision]);

  const filteredKanji = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return kanjiList;
    return kanjiList.filter(
      (k) =>
        k.char.includes(q) ||
        k.meaningId.toLowerCase().includes(q) ||
        k.onyomi.toLowerCase().includes(q) ||
        k.kunyomi.toLowerCase().includes(q) ||
        k.exampleReading.toLowerCase().includes(q)
    );
  }, [kanjiList, search]);

  const filteredKana = useMemo(() => {
    const script = tab === 'hiragana' ? 'hiragana' : 'katakana';
    return kanaList.filter((item) => {
      if (item.script !== script) return false;
      if (kanaSubtypeFilter !== 'all' && item.subtype !== kanaSubtypeFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return item.char.includes(q) || item.romaji.toLowerCase().includes(q);
      }
      return true;
    });
  }, [kanaList, tab, kanaSubtypeFilter, search]);

  const openKanjiModal = async (item: KanjiN5Item) => {
    setSelectedKanji(item);
    const matches = await getSentencesContainingText(item.char);
    setRelatedSentences(matches);
  };

  const cycleKanjiMastery = async (item: KanjiN5Item) => {
    const next: 0 | 1 | 2 = item.masteryStatus === 2 ? 0 : ((item.masteryStatus + 1) as 0 | 1 | 2);
    await updateKanjiMastery(item.char, next);
    setSelectedKanji({ ...item, masteryStatus: next });
    bumpDataRevision();
  };

  const cycleKanaMastery = async (item: KanaItem) => {
    const next: 0 | 1 | 2 = item.masteryStatus === 2 ? 0 : ((item.masteryStatus + 1) as 0 | 1 | 2);
    await updateKanaMastery(item.char, next);
    setSelectedKana({ ...item, masteryStatus: next });
    bumpDataRevision();
  };

  const saveKanjiToSrs = async (item: KanjiN5Item) => {
    await upsertSrsCard('kanji', item.char, item.char, {
      reading: `On: ${item.onyomi} | Kun: ${item.kunyomi}`,
      meaningId: item.meaningId,
      exampleJapanese: `${item.exampleWord} (${item.exampleReading})`,
    });
    bumpDataRevision();
  };

  return (
    <View style={[styles.root, { backgroundColor: isDark ? '#020617' : '#F8FAFC' }]}>
      {/* Segmented Tabs */}
      <View style={styles.tabRow}>
        {(
          [
            { key: 'kanji', label: 'Kanji N5 (103)' },
            { key: 'katakana', label: 'Katakana' },
            { key: 'hiragana', label: 'Hiragana' },
          ] as const
        ).map((t) => {
          const active = tab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => {
                setTab(t.key);
                setKanaSubtypeFilter('all');
              }}
              style={[
                styles.tabBtn,
                {
                  backgroundColor: active ? '#2563EB' : isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: active ? '#2563EB' : isDark ? '#1E293B' : '#CBD5E1',
                },
              ]}>
              <Text style={[styles.tabText, { color: active ? '#FFFFFF' : isDark ? '#CBD5E1' : '#334155' }]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={
            tab === 'kanji'
              ? 'Cari kanji, arti, atau bacaan...'
              : 'Cari huruf atau romaji...'
          }
          placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
          style={[
            styles.searchInput,
            {
              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
              borderColor: isDark ? '#1E293B' : '#CBD5E1',
              color: isDark ? '#F8FAFC' : '#0F172A',
            },
          ]}
        />
      </View>

      {tab !== 'kanji' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subtypeRow}>
          {[
            { key: 'all', label: 'Semua' },
            { key: 'basic', label: 'Dasar (46)' },
            { key: 'dakuten', label: 'Dakuten (゛)' },
            { key: 'handakuten', label: 'Handakuten (゜)' },
            { key: 'yoon', label: 'Combo (拗音)' },
            { key: 'sokuon', label: 'Khusus (っ/ー)' },
          ].map((sub) => {
            const active = kanaSubtypeFilter === sub.key;
            return (
              <Pressable
                key={sub.key}
                onPress={() => setKanaSubtypeFilter(sub.key)}
                style={[
                  styles.subChip,
                  {
                    backgroundColor: active
                      ? isDark
                        ? '#1E3A8A'
                        : '#DBEAFE'
                      : isDark
                      ? '#0F172A'
                      : '#FFFFFF',
                    borderColor: active ? '#3B82F6' : isDark ? '#1E293B' : '#CBD5E1',
                  },
                ]}>
                <Text
                  style={[
                    styles.subChipText,
                    { color: active ? (isDark ? '#93C5FD' : '#1D4ED8') : isDark ? '#94A3B8' : '#475569' },
                  ]}>
                  {sub.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {tab === 'kanji' ? (
        <FlatList
          key="kanji-grid"
          data={filteredKanji}
          numColumns={3}
          keyExtractor={(item) => item.char}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={styles.gridRow}
          renderItem={({ item }) => {
            const badge = MASTERY_LABELS[item.masteryStatus];
            return (
              <Pressable
                onPress={() => openKanjiModal(item)}
                style={[
                  styles.kanjiTile,
                  {
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor:
                      item.masteryStatus === 2
                        ? '#22C55E'
                        : isDark
                        ? '#1E293B'
                        : '#E2E8F0',
                  },
                ]}>
                <View style={styles.tileTop}>
                  <Text style={[styles.seqNo, { color: isDark ? '#64748B' : '#94A3B8' }]}>
                    #{item.seqNo}
                  </Text>
                  <View style={[styles.miniDot, { backgroundColor: badge.fg }]} />
                </View>
                <Text style={[styles.tileChar, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                  {item.char}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.tileMeaning, { color: isDark ? '#94A3B8' : '#475569' }]}>
                  {item.meaningId}
                </Text>
              </Pressable>
            );
          }}
        />
      ) : (
        <FlatList
          key="kana-grid"
          data={filteredKana}
          numColumns={5}
          keyExtractor={(item) => `${item.script}-${item.char}`}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={styles.kanaGridRow}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                setSelectedKana(item);
                speakJapanese(item.char, ttsRate);
              }}
              style={[
                styles.kanaTile,
                {
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor:
                    item.masteryStatus === 2
                      ? '#22C55E'
                      : isDark
                      ? '#1E293B'
                      : '#E2E8F0',
                },
              ]}>
              <Text style={[styles.kanaChar, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                {item.char}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.kanaRomaji, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                {item.romaji}
              </Text>
            </Pressable>
          )}
        />
      )}

      {/* Kanji Detail Modal */}
      <Modal
        visible={Boolean(selectedKanji)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedKanji(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }]}>
            {selectedKanji ? (
              <ScrollView contentContainerStyle={styles.modalBody}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalGroup, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                    {selectedKanji.groupName}
                  </Text>
                  <Pressable onPress={() => setSelectedKanji(null)}>
                    <Ionicons name="close" size={24} color={isDark ? '#94A3B8' : '#475569'} />
                  </Pressable>
                </View>

                <View style={styles.kanjiHeroRow}>
                  <Text style={[styles.kanjiBig, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                    {selectedKanji.char}
                  </Text>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.kanjiMeaningBig, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                      {selectedKanji.meaningId}
                    </Text>
                    <Text style={[styles.kanjiMetaLine, { color: isDark ? '#CBD5E1' : '#334155' }]}>
                      On'yomi: {selectedKanji.onyomi}
                    </Text>
                    <Text style={[styles.kanjiMetaLine, { color: isDark ? '#CBD5E1' : '#334155' }]}>
                      Kun'yomi: {selectedKanji.kunyomi}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.exampleBox,
                    {
                      backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                      borderColor: isDark ? '#334155' : '#E2E8F0',
                    },
                  ]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.exampleLabel, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                      Contoh Kata
                    </Text>
                    <Text style={[styles.exampleWord, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                      {selectedKanji.exampleWord} ({selectedKanji.exampleReading})
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => speakJapanese(selectedKanji.exampleWord, ttsRate)}
                    style={styles.speakCircle}>
                    <Ionicons name="volume-high" size={18} color="#FFFFFF" />
                  </Pressable>
                </View>

                <View style={styles.modalActions}>
                  <Pressable
                    onPress={() => cycleKanjiMastery(selectedKanji)}
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: MASTERY_LABELS[selectedKanji.masteryStatus].bg,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: MASTERY_LABELS[selectedKanji.masteryStatus].fg },
                      ]}>
                      Status: {MASTERY_LABELS[selectedKanji.masteryStatus].text} (Tap ubah)
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => saveKanjiToSrs(selectedKanji)}
                    style={[styles.actionBtn, { backgroundColor: '#FEF3C7' }]}>
                    <Text style={[styles.actionBtnText, { color: '#B45309' }]}>
                      ⭐ Simpan ke Review
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.relatedSection}>
                  <Text style={[styles.relatedTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                    Contoh di Kalimat Kurikulum ({relatedSentences.length})
                  </Text>
                  {relatedSentences.length === 0 ? (
                    <Text style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: 13 }}>
                      Belum muncul di kalimat kurikulum saat ini. Coba masukkan kalimat pakai Kanji ini di Bedah AI!
                    </Text>
                  ) : (
                    relatedSentences.map((s) => (
                      <Link key={s.id} href={`/dissect/${s.id}`} asChild>
                        <Pressable
                          onPress={() => setSelectedKanji(null)}
                          style={[
                            styles.relatedCard,
                            {
                              backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                              borderColor: isDark ? '#334155' : '#E2E8F0',
                            },
                          ]}>
                          <Text style={[styles.relatedJp, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                            {s.japanese}
                          </Text>
                          <Text style={[styles.relatedTrans, { color: isDark ? '#94A3B8' : '#475569' }]}>
                            {s.translationId}
                          </Text>
                        </Pressable>
                      </Link>
                    ))
                  )}
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Kana Detail Modal */}
      <Modal
        visible={Boolean(selectedKana)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedKana(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.kanaModalCard, { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }]}>
            {selectedKana ? (
              <>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalGroup, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                    {selectedKana.script.toUpperCase()} · {selectedKana.rowGroup}
                  </Text>
                  <Pressable onPress={() => setSelectedKana(null)}>
                    <Ionicons name="close" size={24} color={isDark ? '#94A3B8' : '#475569'} />
                  </Pressable>
                </View>

                <View style={styles.kanaCenter}>
                  <Text style={[styles.kanaHuge, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                    {selectedKana.char}
                  </Text>
                  <Text style={[styles.kanaRomajiHuge, { color: isDark ? '#60A5FA' : '#2563EB' }]}>
                    {selectedKana.romaji}
                  </Text>
                  <Text style={[styles.kanaMnemonic, { color: isDark ? '#CBD5E1' : '#334155' }]}>
                    {selectedKana.mnemonicId}
                  </Text>
                </View>

                <View style={styles.modalActions}>
                  <Pressable
                    onPress={() => speakJapanese(selectedKana.char, ttsRate)}
                    style={[styles.actionBtn, { backgroundColor: '#2563EB' }]}>
                    <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>🔊 Dengar</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => cycleKanaMastery(selectedKana)}
                    style={[
                      styles.actionBtn,
                      { backgroundColor: MASTERY_LABELS[selectedKana.masteryStatus].bg },
                    ]}>
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: MASTERY_LABELS[selectedKana.masteryStatus].fg },
                      ]}>
                      Status: {MASTERY_LABELS[selectedKana.masteryStatus].text}
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '800',
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  subtypeRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  subChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    height: 32,
    justifyContent: 'center',
  },
  subChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  gridContent: {
    padding: 16,
    gap: 10,
    paddingBottom: 32,
  },
  gridRow: {
    gap: 10,
  },
  kanjiTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    gap: 3,
  },
  tileTop: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seqNo: {
    fontSize: 10,
    fontWeight: '700',
  },
  miniDot: {
    width: 7,
    height: 7,
    borderRadius: 99,
  },
  tileChar: {
    fontSize: 30,
    fontWeight: '800',
  },
  tileMeaning: {
    fontSize: 11,
    fontWeight: '600',
  },
  kanaGridRow: {
    gap: 8,
  },
  kanaTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
  },
  kanaChar: {
    fontSize: 22,
    fontWeight: '800',
  },
  kanaRomaji: {
    fontSize: 10,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  modalBody: {
    gap: 14,
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalGroup: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  kanjiHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  kanjiBig: {
    fontSize: 64,
    fontWeight: '800',
  },
  kanjiMeaningBig: {
    fontSize: 20,
    fontWeight: '800',
  },
  kanjiMetaLine: {
    fontSize: 14,
  },
  exampleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  exampleLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  exampleWord: {
    fontSize: 16,
    fontWeight: '700',
  },
  speakCircle: {
    width: 38,
    height: 38,
    borderRadius: 99,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  relatedSection: {
    gap: 8,
  },
  relatedTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  relatedCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 2,
  },
  relatedJp: {
    fontSize: 16,
    fontWeight: '700',
  },
  relatedTrans: {
    fontSize: 12,
  },
  kanaModalCard: {
    margin: 20,
    marginBottom: 40,
    borderRadius: 24,
    padding: 20,
    gap: 16,
  },
  kanaCenter: {
    alignItems: 'center',
    gap: 6,
  },
  kanaHuge: {
    fontSize: 64,
    fontWeight: '800',
  },
  kanaRomajiHuge: {
    fontSize: 22,
    fontWeight: '800',
  },
  kanaMnemonic: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 4,
  },
});
