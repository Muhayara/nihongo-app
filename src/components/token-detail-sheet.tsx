import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { getSopStyle } from '@/constants/sop-colors';
import { KanjiDetail, SentenceToken } from '@/types/nihongo';

interface TokenDetailSheetProps {
  token: SentenceToken | null;
  ttsRate: 0.75 | 1.0;
  onSpeakWord: (text: string) => void;
  onBookmarkToken: (token: SentenceToken) => void;
  onBookmarkKanji: (kanji: KanjiDetail, exampleWord: string) => void;
  savedBadgeText: string | null;
}

const SCRIPT_LABELS: Record<SentenceToken['scriptType'], string> = {
  KANJI: 'Kanji',
  HIRAGANA: 'Hiragana',
  KATAKANA: 'Katakana',
  MIXED: 'Kanji + Kana',
  PUNCTUATION: 'Tanda Baca',
};

export function TokenDetailSheet({
  token,
  onSpeakWord,
  onBookmarkToken,
  onBookmarkKanji,
  savedBadgeText,
}: TokenDetailSheetProps) {
  const isDark = useColorScheme() === 'dark';

  if (!token) {
    return (
      <View
        style={[
          styles.emptyCard,
          {
            backgroundColor: isDark ? '#111827' : '#F8FAFC',
            borderColor: isDark ? '#1F2937' : '#E2E8F0',
          },
        ]}>
        <Ionicons name="hand-left-outline" size={24} color={isDark ? '#60A5FA' : '#2563EB'} />
        <Text style={[styles.emptyTitle, { color: isDark ? '#F1F5F9' : '#0F172A' }]}>
          Tap kata atau partikel di atas
        </Text>
        <Text style={[styles.emptySubtitle, { color: isDark ? '#94A3B8' : '#64748B' }]}>
          Lo bisa lihat bacaan Kana, detail Kanji (On/Kun), fungsi partikel (は/に/が/を), konjugasi ます, dan simpan ke Review Deck.
        </Text>
      </View>
    );
  }

  const sop = getSopStyle(token.sopRole, isDark);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#111827' : '#FFFFFF',
          borderColor: isDark ? '#1F2937' : '#E2E8F0',
        },
      ]}>
      <View style={styles.headerRow}>
        <View style={styles.wordBlock}>
          <Text style={[styles.surface, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
            {token.surface}
          </Text>
          <Text style={[styles.reading, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
            {token.reading}
            {token.romaji ? `  ·  ${token.romaji}` : ''}
          </Text>
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => onSpeakWord(token.surface)}
            style={[
              styles.iconBtn,
              { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' },
            ]}>
            <Ionicons name="volume-high" size={18} color={isDark ? '#60A5FA' : '#2563EB'} />
          </Pressable>
          <Pressable
            onPress={() => onBookmarkToken(token)}
            style={[
              styles.iconBtn,
              { backgroundColor: isDark ? '#1E293B' : '#FEF3C7' },
            ]}>
            <Ionicons name="bookmark-outline" size={18} color={isDark ? '#FBBF24' : '#D97706'} />
          </Pressable>
        </View>
      </View>

      {savedBadgeText ? (
        <View style={[styles.savedBanner, { backgroundColor: isDark ? '#14532D' : '#DCFCE7' }]}>
          <Text style={[styles.savedBannerText, { color: isDark ? '#86EFAC' : '#15803D' }]}>
            {savedBadgeText}
          </Text>
        </View>
      ) : null}

      <View style={styles.badgesRow}>
        <View style={[styles.badge, { backgroundColor: sop.bg, borderColor: sop.border }]}>
          <Text style={[styles.badgeText, { color: sop.text }]}>{sop.labelId}</Text>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
              borderColor: isDark ? '#334155' : '#CBD5E1',
            },
          ]}>
          <Text style={[styles.badgeText, { color: isDark ? '#E2E8F0' : '#334155' }]}>
            {token.posLabelId}
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
              borderColor: isDark ? '#334155' : '#CBD5E1',
            },
          ]}>
          <Text style={[styles.badgeText, { color: isDark ? '#94A3B8' : '#475569' }]}>
            {SCRIPT_LABELS[token.scriptType]}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: isDark ? '#94A3B8' : '#64748B' }]}>Arti</Text>
        <Text style={[styles.meaning, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          {token.meaningId}
        </Text>
      </View>

      {token.grammarNoteId ? (
        <View
          style={[
            styles.noteBox,
            {
              backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
              borderColor: isDark ? '#334155' : '#E2E8F0',
            },
          ]}>
          <Text style={[styles.label, { color: isDark ? '#93C5FD' : '#1D4ED8' }]}>
            Catatan Tata Bahasa
          </Text>
          <Text style={[styles.noteText, { color: isDark ? '#E2E8F0' : '#334155' }]}>
            {token.grammarNoteId}
          </Text>
        </View>
      ) : null}

      {token.kanaNoteId ? (
        <View
          style={[
            styles.noteBox,
            {
              backgroundColor: isDark ? '#2E1065' : '#FAF5FF',
              borderColor: isDark ? '#6B21A8' : '#E9D5FF',
            },
          ]}>
          <Text style={[styles.label, { color: isDark ? '#E9D5FF' : '#7E22CE' }]}>
            Tips Baca Kana
          </Text>
          <Text style={[styles.noteText, { color: isDark ? '#F3E8FF' : '#581C87' }]}>
            {token.kanaNoteId}
          </Text>
        </View>
      ) : null}

      {token.conjugation ? (
        <View
          style={[
            styles.noteBox,
            {
              backgroundColor: isDark ? '#1F2937' : '#FFF1F2',
              borderColor: isDark ? '#374151' : '#FECDD3',
            },
          ]}>
          <Text style={[styles.label, { color: isDark ? '#FDA4AF' : '#BE123C' }]}>
            Bedah Konjugasi
          </Text>
          <Text style={[styles.noteText, { color: isDark ? '#F1F5F9' : '#1E293B' }]}>
            • Bentuk Kamus: {token.conjugation.dictionaryForm} ({token.conjugation.group}){'\n'}
            • Akar + Akhiran: {token.conjugation.stem} + {token.conjugation.ending}
            {token.conjugation.negative ? `\n• Negatif: ${token.conjugation.negative}` : ''}
            {token.conjugation.past ? `\n• Lampau: ${token.conjugation.past}` : ''}
            {token.conjugation.teForm ? `\n• Bentuk-て: ${token.conjugation.teForm}` : ''}
          </Text>
        </View>
      ) : null}

      {token.kanjiDetails && token.kanjiDetails.length > 0 ? (
        <View style={styles.section}>
          <Text style={[styles.label, { color: isDark ? '#94A3B8' : '#64748B' }]}>
            Bedah Kanji ({token.kanjiDetails.length})
          </Text>
          <View style={styles.kanjiList}>
            {token.kanjiDetails.map((kj, idx) => (
              <View
                key={`${kj.char}-${idx}`}
                style={[
                  styles.kanjiCard,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                    borderColor: isDark ? '#334155' : '#E2E8F0',
                  },
                ]}>
                <View style={styles.kanjiCharBox}>
                  <Text style={[styles.kanjiChar, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                    {kj.char}
                  </Text>
                  {kj.jlpt ? (
                    <Text style={[styles.jlptTag, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                      {kj.jlpt}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.kanjiMeta}>
                  <Text style={[styles.kanjiMeaning, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                    {kj.meaningId}
                  </Text>
                  <Text style={[styles.kanjiReadings, { color: isDark ? '#CBD5E1' : '#475569' }]}>
                    On: {kj.onyomi || '—'}  ·  Kun: {kj.kunyomi || '—'}
                  </Text>
                </View>
                <Pressable
                  onPress={() => onBookmarkKanji(kj, token.surface)}
                  style={styles.kanjiSaveBtn}>
                  <Ionicons name="add-circle-outline" size={22} color={isDark ? '#FBBF24' : '#D97706'} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  wordBlock: {
    flex: 1,
    gap: 2,
  },
  surface: {
    fontSize: 26,
    fontWeight: '800',
  },
  reading: {
    fontSize: 15,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedBanner: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  savedBannerText: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  section: {
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  meaning: {
    fontSize: 16,
    fontWeight: '700',
  },
  noteBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  noteText: {
    fontSize: 13,
    lineHeight: 19,
  },
  kanjiList: {
    gap: 8,
    marginTop: 4,
  },
  kanjiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 12,
  },
  kanjiCharBox: {
    width: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kanjiChar: {
    fontSize: 28,
    fontWeight: '800',
  },
  jlptTag: {
    fontSize: 10,
    fontWeight: '700',
  },
  kanjiMeta: {
    flex: 1,
    gap: 2,
  },
  kanjiMeaning: {
    fontSize: 14,
    fontWeight: '700',
  },
  kanjiReadings: {
    fontSize: 12,
  },
  kanjiSaveBtn: {
    padding: 4,
  },
});
