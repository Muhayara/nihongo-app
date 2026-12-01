import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getSopStyle } from '@/constants/sop-colors';
import { SumiFonts } from '@/constants/sumi-theme';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { SentenceBreakdown, SentenceToken } from '@/types/nihongo';

interface SopSentenceViewProps {
  sentence: SentenceBreakdown;
  selectedTokenId: string | null;
  onSelectToken: (token: SentenceToken) => void;
  showFurigana: boolean;
  showRomaji: boolean;
  showSopColors: boolean;
}

export function SopSentenceView({
  sentence,
  selectedTokenId,
  onSelectToken,
  showFurigana,
  showRomaji,
  showSopColors,
}: SopSentenceViewProps) {
  const { palette, isDark } = useSumiTheme();

  const shouldShowReadingAbove = (token: SentenceToken): boolean => {
    if (!showFurigana || token.pos === 'PUNCTUATION') return false;
    if (token.scriptType === 'KANJI' || token.scriptType === 'MIXED') {
      return token.reading !== token.surface;
    }
    if (
      token.pos === 'PARTICLE' &&
      (token.surface === 'は' || token.surface === 'へ' || token.surface === 'を')
    ) {
      return true;
    }
    return false;
  };

  return (
    <View style={styles.container}>
      <View style={styles.tokensWrap}>
        {sentence.tokens.map((token) => {
          const isPunct = token.pos === 'PUNCTUATION';
          const isSelected = token.id === selectedTokenId;
          const sop = getSopStyle(token.sopRole, isDark);
          const showTopFurigana = shouldShowReadingAbove(token);

          if (isPunct) {
            return (
              <View key={token.id} style={styles.punctWrap}>
                <Text
                  style={[
                    styles.punctText,
                    { color: palette.inkFaint, fontFamily: SumiFonts.kyokasho },
                  ]}>
                  {token.surface}
                </Text>
              </View>
            );
          }

          return (
            <Pressable
              key={token.id}
              onPress={() => onSelectToken(token)}
              style={[
                styles.tokenChip,
                {
                  backgroundColor: showSopColors ? sop.bg : palette.paper,
                  borderColor: isSelected
                    ? palette.ink
                    : showSopColors
                    ? sop.border
                    : palette.inkLine,
                  borderWidth: isSelected ? 2 : 1,
                },
              ]}>
              {showTopFurigana ? (
                <Text
                  style={[
                    styles.furiganaText,
                    { color: showSopColors ? sop.text : palette.ai },
                  ]}>
                  {token.reading}
                </Text>
              ) : (
                <Text style={styles.furiganaSpacer}> </Text>
              )}

              <Text
                style={[
                  styles.surfaceText,
                  {
                    color: showSopColors ? sop.text : palette.ink,
                    fontFamily: SumiFonts.kyokasho,
                  },
                ]}>
                {token.surface}
              </Text>

              {showRomaji ? (
                <Text style={[styles.romajiText, { color: palette.inkSoft }]}>
                  {token.romaji}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {showSopColors && sentence.clauses.length > 0 ? (
        <View style={styles.clausesSection}>
          <Text style={[styles.sectionMicroTitle, { color: palette.inkFaint }]}>
            Struktur Kalimat (S-O-P):
          </Text>
          <View style={styles.clausesRow}>
            {sentence.clauses
              .filter((c) => c.role !== 'SENTENCE_FINAL')
              .map((clause, index) => {
                const sop = getSopStyle(clause.role, isDark);
                const chunkText = clause.tokenIds
                  .map((tid) => sentence.tokens.find((t) => t.id === tid)?.surface ?? '')
                  .join('');
                if (!chunkText) return null;
                return (
                  <View
                    key={`${clause.role}-${index}`}
                    style={[
                      styles.clausePill,
                      { backgroundColor: sop.bg, borderColor: sop.border },
                    ]}>
                    <Text style={[styles.clauseRoleLabel, { color: sop.text }]}>
                      {clause.labelId}
                    </Text>
                    <Text
                      style={[
                        styles.clauseChunkText,
                        { color: palette.ink, fontFamily: SumiFonts.kyokasho },
                      ]}>
                      {chunkText}
                    </Text>
                  </View>
                );
              })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  tokensWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: 6,
  },
  tokenChip: {
    borderRadius: 2,
    paddingHorizontal: 9,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 30,
  },
  punctWrap: {
    paddingBottom: 6,
    paddingHorizontal: 1,
    justifyContent: 'flex-end',
  },
  punctText: { fontSize: 22 },
  furiganaText: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 14,
    marginBottom: 1,
  },
  furiganaSpacer: {
    fontSize: 11,
    lineHeight: 14,
    marginBottom: 1,
  },
  surfaceText: {
    fontSize: 22,
    lineHeight: 28,
  },
  romajiText: {
    fontSize: 11,
    marginTop: 2,
  },
  clausesSection: {
    gap: 8,
    paddingTop: 6,
  },
  sectionMicroTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  clausesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  clausePill: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 2,
  },
  clauseRoleLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  clauseChunkText: {
    fontSize: 14,
  },
});
