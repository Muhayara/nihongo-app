import { Ionicons } from '@expo/vector-icons';
import { Link, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import { getConversationWithSentences, savePreference } from '@/db/repositories';
import { speakJapanese, speakSequence, stopSpeaking } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';
import { ConversationRecord, SentenceBreakdown } from '@/types/nihongo';

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isDark = useColorScheme() === 'dark';

  const ttsRate = useAppStore((s) => s.ttsRate);
  const showFurigana = useAppStore((s) => s.showFurigana);
  const setPreferences = useAppStore((s) => s.setPreferences);

  const [loading, setLoading] = useState(true);
  const [conversation, setConversation] = useState<ConversationRecord | null>(null);
  const [sentences, setSentences] = useState<SentenceBreakdown[]>([]);
  const [showTranslations, setShowTranslations] = useState(true);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const cancelSeqRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      setLoading(true);
      const data = await getConversationWithSentences(id);
      if (!active) return;
      setConversation(data.conversation);
      setSentences(data.sentences);
      setLoading(false);
    })();
    return () => {
      active = false;
      cancelSeqRef.current?.();
      stopSpeaking();
    };
  }, [id]);

  const togglePlayAll = () => {
    if (playingId) {
      cancelSeqRef.current?.();
      cancelSeqRef.current = null;
      setPlayingId(null);
      return;
    }
    const items = sentences.map((s) => ({ id: s.id, text: s.japanese }));
    cancelSeqRef.current = speakSequence(items, ttsRate, setPlayingId);
  };

  const toggleSpeed = async () => {
    const nextRate: 0.75 | 1.0 = ttsRate === 1.0 ? 0.75 : 1.0;
    setPreferences({ ttsRate: nextRate });
    await savePreference('tts_rate', String(nextRate));
  };

  const toggleFurigana = async () => {
    const next = !showFurigana;
    setPreferences({ showFurigana: next });
    await savePreference('show_furigana', String(next));
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: isDark ? '#020617' : '#F8FAFC' }]}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  if (!conversation) {
    return (
      <View style={[styles.center, { backgroundColor: isDark ? '#020617' : '#F8FAFC' }]}>
        <Text style={{ color: isDark ? '#E2E8F0' : '#334155' }}>Percakapan tidak ditemukan.</Text>
      </View>
    );
  }

  const firstSpeaker = sentences[0]?.speaker;

  return (
    <ScrollView
      style={{ backgroundColor: isDark ? '#020617' : '#F8FAFC' }}
      contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: conversation.title }} />

      <View
        style={[
          styles.situationCard,
          {
            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            borderColor: isDark ? '#1E293B' : '#E2E8F0',
          },
        ]}>
        <Text style={[styles.situationLabel, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
          Situasi Percakapan
        </Text>
        <Text style={[styles.situationText, { color: isDark ? '#E2E8F0' : '#334155' }]}>
          {conversation.situationId}
        </Text>

        <View style={styles.controlsRow}>
          <Pressable
            onPress={togglePlayAll}
            style={[
              styles.playAllBtn,
              { backgroundColor: playingId ? '#DC2626' : '#2563EB' },
            ]}>
            <Ionicons name={playingId ? 'stop' : 'play'} size={16} color="#FFFFFF" />
            <Text style={styles.playAllText}>
              {playingId ? 'Stop Audio' : 'Putar Semua'}
            </Text>
          </Pressable>

          <Pressable
            onPress={toggleSpeed}
            style={[
              styles.chipBtn,
              {
                backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                borderColor: isDark ? '#334155' : '#CBD5E1',
              },
            ]}>
            <Text style={[styles.chipText, { color: isDark ? '#E2E8F0' : '#0F172A' }]}>
              {ttsRate === 0.75 ? '🐢 0.75x' : '⚡ 1.0x'}
            </Text>
          </Pressable>

          <Pressable
            onPress={toggleFurigana}
            style={[
              styles.chipBtn,
              {
                backgroundColor: showFurigana
                  ? isDark
                    ? '#1E3A8A'
                    : '#DBEAFE'
                  : isDark
                  ? '#1E293B'
                  : '#F1F5F9',
                borderColor: isDark ? '#334155' : '#CBD5E1',
              },
            ]}>
            <Text
              style={[
                styles.chipText,
                { color: showFurigana ? (isDark ? '#93C5FD' : '#1D4ED8') : isDark ? '#94A3B8' : '#64748B' },
              ]}>
              あ {showFurigana ? 'ON' : 'OFF'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setShowTranslations((v) => !v)}
            style={[
              styles.chipBtn,
              {
                backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                borderColor: isDark ? '#334155' : '#CBD5E1',
              },
            ]}>
            <Text style={[styles.chipText, { color: isDark ? '#E2E8F0' : '#0F172A' }]}>
              {showTranslations ? 'ID: ON' : 'ID: OFF'}
            </Text>
          </Pressable>
        </View>
      </View>

      <Text style={[styles.tipText, { color: isDark ? '#94A3B8' : '#64748B' }]}>
        Tap balon dialog mana pun untuk membedah kanji, partikel, dan struktur S-O-P-nya.
      </Text>

      <View style={styles.chatList}>
        {sentences.map((s) => {
          const isSecondSpeaker = Boolean(s.speaker && firstSpeaker && s.speaker !== firstSpeaker);
          const isPlaying = playingId === s.id;
          const hiraganaLine = s.tokens.map((t) => t.reading || t.surface).join('');

          return (
            <View
              key={s.id}
              style={[
                styles.bubbleWrapper,
                isSecondSpeaker ? styles.alignRight : styles.alignLeft,
              ]}>
              <Link href={`/dissect/${s.id}`} asChild>
                <Pressable
                  style={[
                    styles.bubble,
                    {
                      backgroundColor: isPlaying
                        ? isDark
                          ? '#1E3A8A'
                          : '#DBEAFE'
                        : isSecondSpeaker
                        ? isDark
                          ? '#172554'
                          : '#EFF6FF'
                        : isDark
                        ? '#0F172A'
                        : '#FFFFFF',
                      borderColor: isPlaying
                        ? '#3B82F6'
                        : isDark
                        ? '#1E293B'
                        : '#E2E8F0',
                    },
                  ]}>
                  <View style={styles.bubbleHeader}>
                    <Text style={[styles.speakerName, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                      {s.speaker || 'Pembicara'}
                    </Text>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        cancelSeqRef.current?.();
                        speakJapanese(s.japanese, ttsRate);
                      }}
                      style={styles.bubbleAudioBtn}>
                      <Ionicons
                        name="volume-high-outline"
                        size={18}
                        color={isDark ? '#93C5FD' : '#2563EB'}
                      />
                    </Pressable>
                  </View>

                  {showFurigana ? (
                    <Text style={[styles.readingLine, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                      {hiraganaLine}
                    </Text>
                  ) : null}

                  <Text style={[styles.jpLine, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                    {s.japanese}
                  </Text>

                  {showTranslations ? (
                    <Text style={[styles.transLine, { color: isDark ? '#CBD5E1' : '#475569' }]}>
                      {s.translationId}
                    </Text>
                  ) : null}

                  <View style={styles.dissectLinkRow}>
                    <Text style={[styles.dissectCta, { color: isDark ? '#60A5FA' : '#2563EB' }]}>
                      Bedah Kalimat →
                    </Text>
                  </View>
                </Pressable>
              </Link>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  situationCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  situationLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  situationText: {
    fontSize: 14,
    lineHeight: 20,
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  playAllText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  chipBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tipText: {
    fontSize: 12,
    textAlign: 'center',
  },
  chatList: {
    gap: 12,
  },
  bubbleWrapper: {
    width: '100%',
  },
  alignLeft: {
    alignItems: 'flex-start',
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  bubble: {
    width: '90%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 4,
  },
  bubbleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  speakerName: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  bubbleAudioBtn: {
    padding: 4,
  },
  readingLine: {
    fontSize: 12,
    fontWeight: '500',
  },
  jpLine: {
    fontSize: 19,
    fontWeight: '700',
    lineHeight: 26,
  },
  transLine: {
    fontSize: 13,
    marginTop: 4,
  },
  dissectLinkRow: {
    marginTop: 6,
    alignItems: 'flex-end',
  },
  dissectCta: {
    fontSize: 12,
    fontWeight: '800',
  },
});
