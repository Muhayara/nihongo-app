import React from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { getSopStyle } from '@/constants/sop-colors';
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
  const isDark = useColorScheme() === 'dark';

  const shouldShowReadingAbove = (token: SentenceToken): boolean => {
    if (!showFurigana || token.pos === 'PUNCTUATION') return false;
    if (token.scriptType === 'KANJI' || token.scriptType === 'MIXED') {
      return token.reading !== token.surface;
    }
    if (token.pos === 'PARTICLE' && (token.surface === 'は' || token.surface === 'へ' || token.surface === 'を')) {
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
                <Text style={[styles.punctText, { color: isDark ? '#94A3B8' : '#64748B' }]}>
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
                  backgroundColor: showSopColors
                    ? sop.bg
                    : isDark
                    ? '#1E293B'
                    : '#F8FAFC',
                  borderColor: isSelected
                    ? isDark
                      ? '#FFFFFF'
                      : '#0F172A'
                    : showSopColors
                    ? sop.border
                    : isDark
                    ? '#334155'
                    : '#E2E8F0',
                  borderWidth: isSelected ? 2 : 1,
                },
              ]}>
              {showTopFurigana ? (
                <Text
                  style={[
                    styles.furiganaText,
                    { color: showSopColors ? sop.text : isDark ? '#93C5FD' : '#2563EB' },
                  ]}>
                  {token.reading}
                </Text>
              ) : (
                <Text style={styles.furiganaSpacer}> </Text>
              )}

              <Text
                style={[
                  styles.surfaceText,
                  { color: showSopColors ? sop.text : isDark ? '#F8FAFC' : '#0F172A' },
                ]}>
                {token.surface}
              </Text>

              {showRomaji ? (
                <Text style={[styles.romajiText, { color: isDark ? '#CBD5E1' : '#475569' }]}>
                  {token.romaji}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {showSopColors && sentence.clauses.length > 0 ? (
        <View style={styles.clausesSection}>
          <Text style={[styles.sectionMicroTitle, { color: isDark ? '#94A3B8' : '#64748B' }]}>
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
                    <Text style={[styles.clauseChunkText, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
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
  container: {
    gap: 14,
  },
  tokensWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: 6,
  },
  tokenChip: {
    borderRadius: 10,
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
  punctText: {
    fontSize: 22,
    fontWeight: '600',
  },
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
    fontWeight: '700',
    lineHeight: 28,
  },
  romajiText: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  clausesSection: {
    gap: 8,
    paddingTop: 6,
  },
  sectionMicroTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  clausesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  clausePill: {
    borderWidth: 1,
    borderRadius: 10,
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
    fontWeight: '600',
  },
});
