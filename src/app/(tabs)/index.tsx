import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import { getDashboardStats, getRecentSentences } from '@/db/repositories';
import { useAppStore } from '@/store/use-app-store';
import { SentenceBreakdown } from '@/types/nihongo';

export default function HomeScreen() {
  const isDark = useColorScheme() === 'dark';
  const dataRevision = useAppStore((s) => s.dataRevision);

  const [stats, setStats] = useState({
    totalSentences: 0,
    aiSentences: 0,
    masteredKanji: 0,
    totalKanji: 103,
    masteredKana: 0,
    totalKana: 211,
    dueSrsCount: 0,
    totalSrsCount: 0,
    quizCorrect: 0,
    quizTotal: 0,
  });
  const [recentSentences, setRecentSentences] = useState<SentenceBreakdown[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [s, recent] = await Promise.all([
        getDashboardStats(),
        getRecentSentences(5),
      ]);
      if (!active) return;
      setStats(s);
      setRecentSentences(recent);
    })();
    return () => {
      active = false;
    };
  }, [dataRevision]);

  const quizAccuracy =
    stats.quizTotal > 0 ? Math.round((stats.quizCorrect / stats.quizTotal) * 100) : 0;

  return (
    <ScrollView
      style={{ backgroundColor: isDark ? '#020617' : '#F8FAFC' }}
      contentContainerStyle={styles.container}>
      <View style={styles.greetingWrap}>
        <Text style={[styles.greetingTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          ようこそ, Bro Kai!
        </Text>
        <Text style={[styles.greetingSub, { color: isDark ? '#94A3B8' : '#475569' }]}>
          Belajar bahasa Jepang per kalimat & percakapan menuju N5 → N2.
        </Text>
      </View>

      {/* Primary AI Action */}
      <Link href="/analyze" asChild>
        <Pressable style={styles.aiBanner}>
          <View style={styles.aiIconBox}>
            <Ionicons name="sparkles" size={24} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.aiTitle}>Bedah Kalimat / Dialog Bebas (AI)</Text>
            <Text style={styles.aiSub}>
              Tempel kalimat apa saja → otomatis pecah Kanji, partikel は/に/が, & S-O-P
            </Text>
          </View>
          <Ionicons name="arrow-forward-circle" size={26} color="#FFFFFF" />
        </Pressable>
      </Link>

      {/* Progress Grid */}
      <View style={styles.statsGrid}>
        <Link href="/kana-kanji" asChild>
          <Pressable
            style={[
              styles.statCard,
              {
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderColor: isDark ? '#1E293B' : '#E2E8F0',
              },
            ]}>
            <Text style={[styles.statValue, { color: isDark ? '#60A5FA' : '#2563EB' }]}>
              {stats.masteredKanji}/{stats.totalKanji}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#94A3B8' : '#475569' }]}>
              Kanji N5 Hafal
            </Text>
          </Pressable>
        </Link>

        <Link href="/kana-kanji" asChild>
          <Pressable
            style={[
              styles.statCard,
              {
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderColor: isDark ? '#1E293B' : '#E2E8F0',
              },
            ]}>
            <Text style={[styles.statValue, { color: isDark ? '#34D399' : '#16A34A' }]}>
              {stats.masteredKana}/{stats.totalKana}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#94A3B8' : '#475569' }]}>
              Kana Dikuasai
            </Text>
          </Pressable>
        </Link>

        <Link href="/review" asChild>
          <Pressable
            style={[
              styles.statCard,
              {
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderColor: isDark ? '#1E293B' : '#E2E8F0',
              },
            ]}>
            <Text style={[styles.statValue, { color: isDark ? '#FBBF24' : '#D97706' }]}>
              {stats.dueSrsCount}
            </Text>
            <Text style={[styles.statLabel, { color: isDark ? '#94A3B8' : '#475569' }]}>
              Kartu Review Due
            </Text>
          </Pressable>
        </Link>

        <View
          style={[
            styles.statCard,
            {
              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
              borderColor: isDark ? '#1E293B' : '#E2E8F0',
            },
          ]}>
          <Text style={[styles.statValue, { color: isDark ? '#F472B6' : '#DB2777' }]}>
            {stats.quizTotal > 0 ? `${quizAccuracy}%` : '—'}
          </Text>
          <Text style={[styles.statLabel, { color: isDark ? '#94A3B8' : '#475569' }]}>
            Akurasi Kuis ({stats.quizTotal})
          </Text>
        </View>
      </View>

      {/* Recommended Shortcuts */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          Mulai Cepat
        </Text>
        <View style={styles.shortcutsRow}>
          <Link href="/lesson/mnn-01" asChild>
            <Pressable
              style={[
                styles.shortcutBtn,
                {
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E2E8F0',
                },
              ]}>
              <Ionicons name="book" size={20} color="#2563EB" />
              <Text style={[styles.shortcutTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                Minna Bab 1
              </Text>
              <Text style={[styles.shortcutSub, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                ～は～です
              </Text>
            </Pressable>
          </Link>

          <Link href="/conversation/conv-it-01" asChild>
            <Pressable
              style={[
                styles.shortcutBtn,
                {
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E2E8F0',
                },
              ]}>
              <Ionicons name="terminal" size={20} color="#7C3AED" />
              <Text style={[styles.shortcutTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                Standup IT
              </Text>
              <Text style={[styles.shortcutSub, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                サーバー・ログ
              </Text>
            </Pressable>
          </Link>
        </View>
      </View>

      {/* Recent Sentences */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          Kalimat Siap Dibedah
        </Text>
        {recentSentences.map((s) => (
          <Link key={s.id} href={`/dissect/${s.id}`} asChild>
            <Pressable
              style={[
                styles.recentCard,
                {
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E2E8F0',
                },
              ]}>
              <View style={styles.recentTop}>
                <Text style={[styles.recentRef, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
                  {s.lessonRef}
                </Text>
                {s.source === 'ai_gemini' ? (
                  <View style={styles.aiBadge}>
                    <Text style={styles.aiBadgeText}>AI</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.recentJp, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                {s.japanese}
              </Text>
              <Text style={[styles.recentTrans, { color: isDark ? '#94A3B8' : '#475569' }]}>
                {s.translationId}
              </Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 18,
    paddingBottom: 32,
  },
  greetingWrap: {
    gap: 4,
  },
  greetingTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  greetingSub: {
    fontSize: 14,
  },
  aiBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  aiIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  aiSub: {
    color: '#DBEAFE',
    fontSize: 12,
    lineHeight: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    width: '48.5%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  shortcutBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  shortcutTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 4,
  },
  shortcutSub: {
    fontSize: 12,
  },
  recentCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  recentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recentRef: {
    fontSize: 11,
    fontWeight: '700',
  },
  aiBadge: {
    backgroundColor: '#7C3AED',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  aiBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  recentJp: {
    fontSize: 17,
    fontWeight: '700',
  },
  recentTrans: {
    fontSize: 13,
  },
});
