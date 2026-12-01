import { Link, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MicroLabel, SumiButton, WashiCard } from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { getConversationWithSentences, savePreference } from '@/db/repositories';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { speakJapanese, speakSequence, stopSpeaking } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';
import { ConversationRecord, SentenceBreakdown } from '@/types/nihongo';

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { palette } = useSumiTheme();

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

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.paper }]}>
        <ActivityIndicator size="large" color={palette.shu} />
      </View>
    );
  }

  if (!conversation) {
    return (
      <View style={[styles.center, { backgroundColor: palette.paper }]}>
        <Text style={{ color: palette.inkSoft }}>Percakapan tidak ditemukan.</Text>
      </View>
    );
  }

  const firstSpeaker = sentences[0]?.speaker;

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: conversation.title }} />

      <WashiCard>
        <MicroLabel>状況 · Situasi Percakapan</MicroLabel>
        <Text style={[styles.situationText, { color: palette.inkSoft }]}>
          {conversation.situationId}
        </Text>

        <View style={styles.controlsRow}>
          <SumiButton
            label={playingId ? '⏹ Stop' : '▶ Putar Semua'}
            tone={playingId ? 'shu' : 'ink'}
            onPress={togglePlayAll}
            style={{ paddingVertical: 8, paddingHorizontal: 12 }}
          />

          <Pressable
            onPress={async () => {
              const next: 0.75 | 1.0 = ttsRate === 1.0 ? 0.75 : 1.0;
              setPreferences({ ttsRate: next });
              await savePreference('tts_rate', String(next));
            }}
            style={[styles.chipBtn, { borderColor: palette.inkLine }]}>
            <Text style={[styles.chipText, { color: palette.ink }]}>
              {ttsRate === 0.75 ? '🐢 0.75x' : '⚡ 1.0x'}
            </Text>
          </Pressable>

          <Pressable
            onPress={async () => {
              const next = !showFurigana;
              setPreferences({ showFurigana: next });
              await savePreference('show_furigana', String(next));
            }}
            style={[
              styles.chipBtn,
              {
                borderColor: showFurigana ? palette.ai : palette.inkLine,
                backgroundColor: showFurigana ? palette.paper : 'transparent',
              },
            ]}>
            <Text style={[styles.chipText, { color: showFurigana ? palette.ai : palette.inkFaint }]}>
              あ {showFurigana ? 'ON' : 'OFF'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setShowTranslations((v) => !v)}
            style={[styles.chipBtn, { borderColor: palette.inkLine }]}>
            <Text style={[styles.chipText, { color: palette.inkSoft }]}>
              ID {showTranslations ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
        </View>
      </WashiCard>

      <Text style={[styles.tipText, { color: palette.inkFaint }]}>
        Tap balon dialog mana pun untuk membedah Kanji, partikel, dan struktur S-O-P-nya.
      </Text>

      <View style={styles.chatList}>
        {sentences.map((s) => {
          const isSecondSpeaker = Boolean(
            s.speaker && firstSpeaker && s.speaker !== firstSpeaker
          );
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
                      backgroundColor: palette.paper2,
                      borderColor: isPlaying
                        ? palette.shu
                        : isSecondSpeaker
                        ? palette.ai
                        : palette.inkLine,
                      borderWidth: isPlaying ? 2 : 1,
                    },
                  ]}>
                  <View style={styles.bubbleHeader}>
                    <Text
                      style={[
                        styles.speakerName,
                        { color: isSecondSpeaker ? palette.ai : palette.shu },
                      ]}>
                      {s.speaker || 'Pembicara'}
                    </Text>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        cancelSeqRef.current?.();
                        speakJapanese(s.japanese, ttsRate);
                      }}>
                      <Text style={{ color: palette.inkSoft, fontSize: 15 }}>🔊</Text>
                    </Pressable>
                  </View>

                  {showFurigana ? (
                    <Text style={[styles.readingLine, { color: palette.inkFaint }]}>
                      {hiraganaLine}
                    </Text>
                  ) : null}

                  <Text
                    style={[
                      styles.jpLine,
                      { color: palette.ink, fontFamily: SumiFonts.kyokasho },
                    ]}>
                    {s.japanese}
                  </Text>

                  {showTranslations ? (
                    <Text style={[styles.transLine, { color: palette.inkSoft }]}>
                      {s.translationId}
                    </Text>
                  ) : null}

                  <Text style={[styles.dissectCta, { color: palette.shu }]}>
                    Bedah Kalimat →
                  </Text>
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { padding: 16, gap: 14, paddingBottom: 40 },
  situationText: { fontSize: 13, lineHeight: 19, marginTop: 6 },
  controlsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chipBtn: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  tipText: { fontSize: 12, textAlign: 'center' },
  chatList: { gap: 12 },
  bubbleWrapper: { width: '100%' },
  alignLeft: { alignItems: 'flex-start' },
  alignRight: { alignItems: 'flex-end' },
  bubble: { width: '90%', borderRadius: 2, padding: 14, gap: 4 },
  bubbleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  speakerName: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  readingLine: { fontSize: 12 },
  jpLine: { fontSize: 19, lineHeight: 26 },
  transLine: { fontSize: 13, marginTop: 4 },
  dissectCta: { fontSize: 12, fontWeight: '700', marginTop: 6, textAlign: 'right' },
});
