import { Link, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  HankoStamp,
  MicroLabel,
  SumiButton,
  SumiTopBar,
  WashiCard,
} from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { getLessonsWithStats } from '@/db/repositories';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { useAppStore } from '@/store/use-app-store';
import { LessonCategory, LessonRecord } from '@/types/nihongo';

type FilterType = 'all' | LessonCategory;

export default function SentencesTabScreen() {
  const { palette, t } = useSumiTheme();
  const router = useRouter();
  const dataRevision = useAppStore((s) => s.dataRevision);

  const [lessons, setLessons] = useState<LessonRecord[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');

  useEffect(() => {
    let active = true;
    getLessonsWithStats().then((list) => {
      if (active) setLessons(list);
    });
    return () => {
      active = false;
    };
  }, [dataRevision]);

  const filters: { key: FilterType; label: string }[] = [
    { key: 'all', label: t.sentences.all },
    { key: 'minna', label: t.sentences.minna },
    { key: 'it_japan', label: t.sentences.it },
    { key: 'custom', label: t.sentences.custom },
  ];

  const filtered =
    filter === 'all' ? lessons : lessons.filter((l) => l.category === filter);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.root, { backgroundColor: palette.paper }]}>
      <SumiTopBar title={t.sentences.title} />

      <View style={[styles.headerBox, { borderBottomColor: palette.inkLine }]}>
        <Text style={[styles.jpHeading, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
          文と会話
        </Text>
        <Text style={[styles.intro, { color: palette.inkSoft }]}>
          {t.sentences.intro}
        </Text>

        <SumiButton
          label={`✨ ${t.sentences.aiCta}`}
          tone="shu"
          onPress={() => router.push('/analyze')}
        />

        <View style={styles.filterRow}>
          {filters.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[
                  styles.filterChip,
                  {
                    borderColor: active ? palette.ink : palette.inkLine,
                    backgroundColor: active ? palette.ink : 'transparent',
                  },
                ]}>
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? palette.paper : palette.inkSoft },
                  ]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Link href={`/lesson/${item.id}`} asChild>
            <Pressable>
              <WashiCard>
                <View style={styles.cardTop}>
                  <HankoStamp
                    text={item.level}
                    tone={
                      item.category === 'it_japan'
                        ? 'ai'
                        : item.category === 'custom'
                        ? 'matcha'
                        : 'shu'
                    }
                  />
                  <MicroLabel>
                    {`${item.conversationCount ?? 0} DIALOG · ${item.sentenceCount ?? 0} KALIMAT`}
                  </MicroLabel>
                </View>

                <Text style={[styles.title, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
                  {item.title}
                </Text>
                <Text style={[styles.desc, { color: palette.inkSoft }]}>
                  {item.description}
                </Text>

                <Text style={[styles.openText, { color: palette.shu }]}>
                  Buka & Bedah →
                </Text>
              </WashiCard>
            </Pressable>
          </Link>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerBox: {
    padding: 16,
    gap: 10,
    borderBottomWidth: 1,
  },
  jpHeading: {
    fontSize: 22,
  },
  intro: {
    fontSize: 12,
    lineHeight: 18,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  filterText: {
    fontSize: 11,
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  openText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 10,
    textAlign: 'right',
  },
});
