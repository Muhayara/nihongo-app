import { Link, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { HankoStamp, MicroLabel, WashiCard } from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { getLessonDetail } from '@/db/repositories';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { speakJapanese } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';
import { ConversationRecord, LessonRecord, SentenceBreakdown } from '@/types/nihongo';

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { palette } = useSumiTheme();
  const ttsRate = useAppStore((s) => s.ttsRate);
  const dataRevision = useAppStore((s) => s.dataRevision);

  const [loading, setLoading] = useState(true);
  const [lesson, setLesson] = useState<LessonRecord | null>(null);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [sentences, setSentences] = useState<SentenceBreakdown[]>([]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      setLoading(true);
      const data = await getLessonDetail(id);
      if (!active) return;
      setLesson(data.lesson);
      setConversations(data.conversations);
      setSentences(data.sentences);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [id, dataRevision]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.paper }]}>
        <ActivityIndicator size="large" color={palette.shu} />
      </View>
    );
  }

  if (!lesson) {
    return (
      <View style={[styles.center, { backgroundColor: palette.paper }]}>
        <Text style={{ color: palette.inkSoft }}>Bab tidak ditemukan.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: lesson.title }} />

      <WashiCard watermark="章">
        <HankoStamp text={lesson.level} tone="shu" />
        <Text style={[styles.heroTitle, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
          {lesson.title}
        </Text>
        <Text style={[styles.heroDesc, { color: palette.inkSoft }]}>
          {lesson.description}
        </Text>
      </WashiCard>

      {conversations.length > 0 ? (
        <View style={styles.section}>
          <MicroLabel>会話 · Mode Percakapan</MicroLabel>
          {conversations.map((conv) => (
            <Link key={conv.id} href={`/conversation/${conv.id}`} asChild>
              <Pressable>
                <WashiCard watermark="話">
                  <Text style={[styles.convTitle, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
                    {conv.title}
                  </Text>
                  <Text style={[styles.convSub, { color: palette.inkSoft }]}>
                    {conv.situationId} · {conv.sentenceCount ?? 0} kalimat
                  </Text>
                  <Text style={{ color: palette.shu, fontSize: 12, fontWeight: '700', marginTop: 8 }}>
                    Buka Dialog →
                  </Text>
                </WashiCard>
              </Pressable>
            </Link>
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <MicroLabel>{`文 · Kalimat untuk Dibedah (${sentences.length})`}</MicroLabel>
        {sentences.map((item, idx) => (
          <Link key={item.id} href={`/dissect/${item.id}`} asChild>
            <Pressable>
              <WashiCard>
                <View style={styles.sentTop}>
                  <MicroLabel>
                    {`#${idx + 1} ${item.speaker ? `· ${item.speaker}` : '· Pola Kalimat'}`}
                  </MicroLabel>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      speakJapanese(item.japanese, ttsRate);
                    }}>
                    <Text style={{ color: palette.inkSoft, fontSize: 14 }}>🔊</Text>
                  </Pressable>
                </View>
                <Text style={[styles.sentJp, { color: palette.ink, fontFamily: SumiFonts.kyokasho }]}>
                  {item.japanese}
                </Text>
                <Text style={[styles.sentTrans, { color: palette.inkSoft }]}>
                  {item.translationId}
                </Text>
              </WashiCard>
            </Pressable>
          </Link>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { padding: 16, gap: 18, paddingBottom: 40 },
  heroTitle: { fontSize: 20, marginTop: 10 },
  heroDesc: { fontSize: 13, lineHeight: 20, marginTop: 4 },
  section: { gap: 10 },
  convTitle: { fontSize: 16 },
  convSub: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  sentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sentJp: { fontSize: 19, marginTop: 6 },
  sentTrans: { fontSize: 13, marginTop: 4 },
});
