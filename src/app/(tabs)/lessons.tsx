import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import { getLessonsWithStats } from '@/db/repositories';
import { useAppStore } from '@/store/use-app-store';
import { LessonCategory, LessonRecord } from '@/types/nihongo';

type FilterType = 'all' | LessonCategory;

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'minna', label: 'Minna N5' },
  { key: 'it_japan', label: 'IT Jepang' },
  { key: 'custom', label: 'AI Custom' },
];

export default function LessonsScreen() {
  const isDark = useColorScheme() === 'dark';
  const dataRevision = useAppStore((s) => s.dataRevision);

  const [lessons, setLessons] = useState<LessonRecord[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');

  useEffect(() => {
    let active = true;
    (async () => {
      const list = await getLessonsWithStats();
      if (!active) return;
      setLessons(list);
    })();
    return () => {
      active = false;
    };
  }, [dataRevision]);

  const filtered =
    filter === 'all' ? lessons : lessons.filter((l) => l.category === filter);

  return (
    <View style={[styles.root, { backgroundColor: isDark ? '#020617' : '#F8FAFC' }]}>
      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active
                    ? '#2563EB'
                    : isDark
                    ? '#0F172A'
                    : '#FFFFFF',
                  borderColor: active
                    ? '#2563EB'
                    : isDark
                    ? '#1E293B'
                    : '#CBD5E1',
                },
              ]}>
              <Text
                style={[
                  styles.filterText,
                  { color: active ? '#FFFFFF' : isDark ? '#CBD5E1' : '#334155' },
                ]}>
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Link href={`/lesson/${item.id}`} asChild>
            <Pressable
              style={[
                styles.card,
                {
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E2E8F0',
                },
              ]}>
              <View style={styles.cardTop}>
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor:
                        item.category === 'it_japan'
                          ? '#7C3AED'
                          : item.category === 'custom'
                          ? '#0D9488'
                          : '#2563EB',
                    },
                  ]}>
                  <Text style={styles.badgeText}>{item.level}</Text>
                </View>
                <Text style={[styles.countsText, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                  {item.conversationCount ?? 0} dialog · {item.sentenceCount ?? 0} kalimat
                </Text>
              </View>

              <Text style={[styles.title, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                {item.title}
              </Text>
              <Text style={[styles.desc, { color: isDark ? '#94A3B8' : '#475569' }]}>
                {item.description}
              </Text>

              <View style={styles.footer}>
                <Text style={[styles.openText, { color: isDark ? '#60A5FA' : '#2563EB' }]}>
                  Buka Bab
                </Text>
                <Ionicons name="chevron-forward" size={16} color={isDark ? '#60A5FA' : '#2563EB'} />
              </View>
            </Pressable>
          </Link>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={{ color: isDark ? '#94A3B8' : '#64748B' }}>
              Belum ada materi di kategori ini.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
    gap: 8,
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  countsText: {
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
    marginTop: 4,
  },
  openText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyBox: {
    padding: 32,
    alignItems: 'center',
  },
});
