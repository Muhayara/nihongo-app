import { Ionicons } from '@expo/vector-icons';
import { Link, Stack, useLocalSearchParams } from 'expo-router';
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

import { getLessonDetail } from '@/db/repositories';
import { speakJapanese } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';
import { ConversationRecord, LessonRecord, SentenceBreakdown } from '@/types/nihongo';

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isDark = useColorScheme() === 'dark';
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
      <View style={[styles.center, { backgroundColor: isDark ? '#020617' : '#F8FAFC' }]}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  if (!lesson) {
    return (
      <View style={[styles.center, { backgroundColor: isDark ? '#020617' : '#F8FAFC' }]}>
        <Text style={{ color: isDark ? '#E2E8F0' : '#334155' }}>Bab tidak ditemukan.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: isDark ? '#020617' : '#F8FAFC' }}
      contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: lesson.title }} />

      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            borderColor: isDark ? '#1E293B' : '#E2E8F0',
          },
        ]}>
        <View style={styles.levelBadge}>
          <Text style={styles.levelText}>{lesson.level}</Text>
        </View>
        <Text style={[styles.heroTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          {lesson.title}
        </Text>
        <Text style={[styles.heroDesc, { color: isDark ? '#94A3B8' : '#475569' }]}>
          {lesson.description}
        </Text>
      </View>

      {conversations.length > 0 ? (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
            Mode Percakapan
          </Text>
          {conversations.map((conv) => (
            <Link key={conv.id} href={`/conversation/${conv.id}`} asChild>
              <Pressable
                style={[
                  styles.convCard,
                  {
                    backgroundColor: isDark ? '#172554' : '#EFF6FF',
                    borderColor: isDark ? '#1D4ED8' : '#BFDBFE',
                  },
                ]}>
                <View style={styles.convIcon}>
                  <Ionicons name="chatbubbles" size={22} color={isDark ? '#93C5FD' : '#2563EB'} />
                </View>
                <View style={styles.convBody}>
                  <Text style={[styles.convTitle, { color: isDark ? '#F8FAFC' : '#1E3A8A' }]}>
                    {conv.title}
                  </Text>
                  <Text style={[styles.convSub, { color: isDark ? '#BFDBFE' : '#3B82F6' }]}>
                    {conv.situationId} · {conv.sentenceCount ?? 0} kalimat
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={isDark ? '#93C5FD' : '#2563EB'} />
              </Pressable>
            </Link>
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          Daftar Kalimat untuk Dibedah ({sentences.length})
        </Text>
        {sentences.map((item, idx) => (
          <Link key={item.id} href={`/dissect/${item.id}`} asChild>
            <Pressable
              style={[
                styles.sentenceCard,
                {
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E2E8F0',
                },
              ]}>
              <View style={styles.sentTop}>
                <Text style={[styles.sentMeta, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                  #{idx + 1} {item.speaker ? `· ${item.speaker}` : '· Pola Kalimat'}
                </Text>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    speakJapanese(item.japanese, ttsRate);
                  }}
                  style={styles.miniSpeakBtn}>
                  <Ionicons name="volume-medium" size={18} color={isDark ? '#94A3B8' : '#64748B'} />
                </Pressable>
              </View>
              <Text style={[styles.sentJp, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                {item.japanese}
              </Text>
              <Text style={[styles.sentTrans, { color: isDark ? '#94A3B8' : '#475569' }]}>
                {item.translationId}
              </Text>
            </Pressable>
          </Link>
        ))}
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
    gap: 20,
    paddingBottom: 40,
  },
  heroCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  levelBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  levelText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  heroDesc: {
    fontSize: 14,
    lineHeight: 20,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  convIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
  },
  convBody: {
    flex: 1,
    gap: 3,
  },
  convTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  convSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  sentenceCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  sentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sentMeta: {
    fontSize: 11,
    fontWeight: '700',
  },
  miniSpeakBtn: {
    padding: 4,
  },
  sentJp: {
    fontSize: 18,
    fontWeight: '700',
  },
  sentTrans: {
    fontSize: 13,
  },
});
