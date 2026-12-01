import { Link } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MicroLabel, WashiCard } from '@/components/sumi/sumi-ui';
import { getSopStyle } from '@/constants/sop-colors';
import { SumiFonts } from '@/constants/sumi-theme';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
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
  const { palette, isDark } = useSumiTheme();

  if (!token) {
    return (
      <WashiCard>
        <Text style={[styles.emptyTitle, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
          Tap kata atau partikel di atas
        </Text>
        <Text style={[styles.emptySubtitle, { color: palette.inkSoft }]}>
          Lihat bacaan Kana, info Kanji (On/Kun), fungsi partikel (は/に/が/を), konjugasi ます, dan simpan ke Review Deck.
        </Text>
      </WashiCard>
    );
  }

  const sop = getSopStyle(token.sopRole, isDark);

  return (
    <WashiCard>
      <View style={styles.headerRow}>
        <View style={styles.wordBlock}>
          <Text style={[styles.surface, { color: palette.ink, fontFamily: SumiFonts.kyokasho }]}>
            {token.surface}
          </Text>
          <Text style={[styles.reading, { color: palette.shu }]}>
            {token.reading}
            {token.romaji ? `  ·  ${token.romaji}` : ''}
          </Text>
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => onSpeakWord(token.surface)}
            style={[styles.iconBtn, { borderColor: palette.inkLine, backgroundColor: palette.paper }]}>
            <Text style={{ color: palette.ink, fontSize: 14 }}>🔊</Text>
          </Pressable>
          <Pressable
            onPress={() => onBookmarkToken(token)}
            style={[styles.iconBtn, { borderColor: palette.inkLine, backgroundColor: palette.paper }]}>
            <Text style={{ color: palette.kin, fontSize: 15 }}>★</Text>
          </Pressable>
        </View>
      </View>

      {savedBadgeText ? (
        <View style={[styles.savedBanner, { borderColor: palette.matcha }]}>
          <Text style={[styles.savedBannerText, { color: palette.matcha }]}>
            {savedBadgeText}
          </Text>
        </View>
      ) : null}

      <View style={styles.badgesRow}>
        <View style={[styles.badge, { backgroundColor: sop.bg, borderColor: sop.border }]}>
          <Text style={[styles.badgeText, { color: sop.text }]}>{sop.labelId}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: palette.paper, borderColor: palette.inkLine }]}>
          <Text style={[styles.badgeText, { color: palette.inkSoft }]}>{token.posLabelId}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: palette.paper, borderColor: palette.inkLine }]}>
          <Text style={[styles.badgeText, { color: palette.inkFaint }]}>
            {SCRIPT_LABELS[token.scriptType]}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <MicroLabel>Arti</MicroLabel>
        <Text style={[styles.meaning, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
          {token.meaningId}
        </Text>
      </View>

      {token.grammarNoteId ? (
        <View style={[styles.noteBox, { backgroundColor: palette.paper, borderColor: palette.inkLine }]}>
          <MicroLabel>Catatan Tata Bahasa</MicroLabel>
          <Text style={[styles.noteText, { color: palette.inkSoft }]}>
            {token.grammarNoteId}
          </Text>
        </View>
      ) : null}

      {token.kanaNoteId ? (
        <View style={[styles.noteBox, { backgroundColor: palette.paper, borderColor: palette.ai }]}>
          <MicroLabel>Tips Baca Kana</MicroLabel>
          <Text style={[styles.noteText, { color: palette.inkSoft }]}>
            {token.kanaNoteId}
          </Text>
        </View>
      ) : null}

      {token.conjugation ? (
        <View style={[styles.noteBox, { backgroundColor: palette.paper, borderColor: palette.shu }]}>
          <MicroLabel>Bedah Konjugasi</MicroLabel>
          <Text style={[styles.noteText, { color: palette.ink }]}>
            • Kamus: {token.conjugation.dictionaryForm} ({token.conjugation.group}){'\n'}
            • Akar + Akhiran: {token.conjugation.stem} + {token.conjugation.ending}
            {token.conjugation.negative ? `\n• Negatif: ${token.conjugation.negative}` : ''}
            {token.conjugation.past ? `\n• Lampau: ${token.conjugation.past}` : ''}
            {token.conjugation.teForm ? `\n• Bentuk-て: ${token.conjugation.teForm}` : ''}
          </Text>
        </View>
      ) : null}

      {token.kanjiDetails && token.kanjiDetails.length > 0 ? (
        <View style={styles.section}>
          <MicroLabel>{`Bedah Kanji (${token.kanjiDetails.length})`}</MicroLabel>
          <View style={styles.kanjiList}>
            {token.kanjiDetails.map((kj, idx) => (
              <Link key={`${kj.char}-${idx}`} href={`/kanji/${kj.char}`} asChild>
                <Pressable
                  style={[
                    styles.kanjiCard,
                    { backgroundColor: palette.paper, borderColor: palette.inkLine },
                  ]}>
                  <View style={styles.kanjiCharBox}>
                    <Text style={[styles.kanjiChar, { color: palette.ink, fontFamily: SumiFonts.kyokasho }]}>
                      {kj.char}
                    </Text>
                    {kj.jlpt ? (
                      <Text style={{ fontSize: 10, color: palette.shu, fontWeight: '700' }}>
                        {kj.jlpt}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.kanjiMeta}>
                    <Text style={[styles.kanjiMeaning, { color: palette.ink }]}>
                      {kj.meaningId}
                    </Text>
                    <Text style={[styles.kanjiReadings, { color: palette.inkSoft }]}>
                      On: {kj.onyomi || '—'} · Kun: {kj.kunyomi || '—'}
                    </Text>
                    <Text style={{ color: palette.ai, fontSize: 11, fontWeight: '700' }}>
                      Buka di SUMI Kanji →
                    </Text>
                  </View>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      onBookmarkKanji(kj, token.surface);
                    }}
                    style={styles.kanjiSaveBtn}>
                    <Text style={{ color: palette.kin, fontSize: 18 }}>★</Text>
                  </Pressable>
                </Pressable>
              </Link>
            ))}
          </View>
        </View>
      ) : null}
    </WashiCard>
  );
}

const styles = StyleSheet.create({
  emptyTitle: { fontSize: 15, marginBottom: 4 },
  emptySubtitle: { fontSize: 13, lineHeight: 19 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  wordBlock: { flex: 1, gap: 2 },
  surface: { fontSize: 28 },
  reading: { fontSize: 14, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedBanner: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 8,
  },
  savedBannerText: { fontSize: 12, fontWeight: '700' },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  badge: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  section: { gap: 4, marginTop: 12 },
  meaning: { fontSize: 16 },
  noteBox: {
    borderWidth: 1,
    borderRadius: 2,
    padding: 12,
    gap: 4,
    marginTop: 10,
  },
  noteText: { fontSize: 13, lineHeight: 19 },
  kanjiList: { gap: 8, marginTop: 4 },
  kanjiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 2,
    padding: 10,
    gap: 12,
  },
  kanjiCharBox: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kanjiChar: { fontSize: 28 },
  kanjiMeta: { flex: 1, gap: 2 },
  kanjiMeaning: { fontSize: 14, fontWeight: '700' },
  kanjiReadings: { fontSize: 12 },
  kanjiSaveBtn: { padding: 4 },
});
