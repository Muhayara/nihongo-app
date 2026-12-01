import { Link } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isRomaji, toHiragana } from 'wanakana';

import { MicroLabel, SumiTopBar } from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { getSumiDataset } from '@/data/sumi-dataset';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { normalizeKana } from '@/lib/answer';
import { stageOf, Stage } from '@/srs/fsrs-engine';
import { useAppStore } from '@/store/use-app-store';
import { Level, LEVELS, SumiKanji, SumiVocab } from '@/types/sumi';

const INK_OPACITY: Record<Stage | 'none', number> = {
  none: 0.28,
  seed: 0.48,
  sprout: 0.68,
  leaf: 0.85,
  flower: 1,
  fruit: 1,
};

export default function BrowseInkWallScreen() {
  const { palette, t } = useSumiTheme();
  const data = useMemo(() => getSumiDataset(), []);
  const cards = useAppStore((s) => s.cards);

  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<Level | 0>(0);
  const [tab, setTab] = useState<'kanji' | 'words'>('kanji');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const kana = q
      ? isRomaji(q)
        ? normalizeKana(toHiragana(q))
        : normalizeKana(q)
      : '';
    const hanChars = new Set([...q].filter((c) => /\p{Script=Han}/u.test(c)));

    const kanji = data.kanji.filter((k: SumiKanji) => {
      if (level && k.lv !== level) return false;
      if (!q) return true;
      if (hanChars.size) return hanChars.has(k.c);
      return (
        k.m.some((m) => m.toLowerCase().includes(q)) ||
        (Boolean(kana) &&
          [...k.on, ...k.kun].some((r) =>
            normalizeKana(r.replace(/[.-]/g, '')).startsWith(kana)
          ))
      );
    });

    const words = data.vocab.filter((v: SumiVocab) => {
      if (level && v.lv !== level) return false;
      if (!q) return true;
      return (
        v.w.includes(q) ||
        v.m.toLowerCase().includes(q) ||
        (Boolean(kana) && normalizeKana(v.r).startsWith(kana))
      );
    });

    return { kanji, words };
  }, [data, level, query]);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.root, { backgroundColor: palette.paper }]}>
      <SumiTopBar title={t.browse.title} />

      <View style={[styles.headerBox, { borderBottomColor: palette.inkLine }]}>
        <View style={styles.titleRow}>
          <Text style={[styles.jpHeading, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
            漢字の壁
          </Text>
          <Text style={[styles.subHeading, { color: palette.inkSoft }]}>
            {t.browse.intro}
          </Text>
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.browse.search}
          placeholderTextColor={palette.inkFaint}
          style={[
            styles.searchInput,
            {
              color: palette.ink,
              borderColor: palette.inkLine,
              backgroundColor: palette.paper2,
            },
          ]}
        />

        <View style={styles.filtersRow}>
          <View style={styles.segGroup}>
            {([0, ...LEVELS] as const).map((lv) => {
              const active = level === lv;
              return (
                <Pressable
                  key={lv}
                  onPress={() => setLevel(lv)}
                  style={[
                    styles.segBtn,
                    {
                      borderColor: active ? palette.ink : palette.inkLine,
                      backgroundColor: active ? palette.ink : 'transparent',
                    },
                  ]}>
                  <Text
                    style={[
                      styles.segText,
                      { color: active ? palette.paper : palette.inkSoft },
                    ]}>
                    {lv === 0 ? t.browse.all : `N${lv}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.segGroup}>
            {(
              [
                { k: 'kanji', label: `${t.browse.kanji} · ${filtered.kanji.length}` },
                { k: 'words', label: `${t.browse.words} · ${filtered.words.length}` },
              ] as const
            ).map((item) => {
              const active = tab === item.k;
              return (
                <Pressable
                  key={item.k}
                  onPress={() => setTab(item.k)}
                  style={[
                    styles.segBtn,
                    {
                      borderColor: active ? palette.shu : palette.inkLine,
                      backgroundColor: active ? palette.shu : 'transparent',
                    },
                  ]}>
                  <Text
                    style={[
                      styles.segText,
                      { color: active ? palette.paper : palette.inkSoft },
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {tab === 'kanji' ? (
        <FlatList
          key="sumi-kanji-wall"
          data={filtered.kanji}
          numColumns={5}
          keyExtractor={(item) => item.c}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={styles.gridRow}
          initialNumToRender={45}
          renderItem={({ item }) => {
            const st = stageOf(cards[`k:${item.c}`]);
            const opacity = INK_OPACITY[st ?? 'none'];
            return (
              <Link href={`/kanji/${item.c}`} asChild>
                <Pressable
                  style={[
                    styles.kanjiTile,
                    {
                      backgroundColor: palette.paper2,
                      borderColor: st ? palette.inkLine : 'transparent',
                    },
                  ]}>
                  <Text
                    style={[
                      styles.tileChar,
                      { color: palette.ink, opacity, fontFamily: SumiFonts.kyokasho },
                    ]}>
                    {item.c}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.tileMeaning, { color: palette.inkFaint }]}>
                    {item.m[0]}
                  </Text>
                </Pressable>
              </Link>
            );
          }}
        />
      ) : (
        <FlatList
          key="sumi-vocab-list"
          data={filtered.words.slice(0, 200)}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.vocabContent}
          initialNumToRender={25}
          renderItem={({ item }) => {
            const learned = Boolean(cards[`v:${item.id}`]);
            return (
              <Link href={`/word/${item.id}`} asChild>
                <Pressable
                  style={[
                    styles.vocabRow,
                    {
                      backgroundColor: palette.paper2,
                      borderColor: palette.inkLine,
                    },
                  ]}>
                  <View style={styles.vocabLeft}>
                    <Text
                      style={[
                        styles.vocabWord,
                        { color: palette.ink, fontFamily: SumiFonts.minchoBold },
                      ]}>
                      {item.w}
                    </Text>
                    <Text style={[styles.vocabReading, { color: palette.inkFaint }]}>
                      {item.r}
                    </Text>
                  </View>
                  <View style={styles.vocabRight}>
                    <Text
                      numberOfLines={2}
                      style={[styles.vocabMeaning, { color: palette.inkSoft }]}>
                      {item.m}
                    </Text>
                    <MicroLabel>
                      {`N${item.lv}${learned ? ' · 済' : ''}`}
                    </MicroLabel>
                  </View>
                </Pressable>
              </Link>
            );
          }}
        />
      )}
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
  titleRow: {
    gap: 2,
  },
  jpHeading: {
    fontSize: 22,
  },
  subHeading: {
    fontSize: 12,
    lineHeight: 17,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  filtersRow: {
    gap: 8,
  },
  segGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  segBtn: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  segText: {
    fontSize: 11,
    fontWeight: '700',
  },
  gridContent: {
    padding: 12,
    gap: 8,
    paddingBottom: 28,
  },
  gridRow: {
    gap: 8,
  },
  kanjiTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 2,
    paddingVertical: 8,
    paddingHorizontal: 3,
    alignItems: 'center',
    gap: 2,
  },
  tileChar: {
    fontSize: 24,
  },
  tileMeaning: {
    fontSize: 9,
  },
  vocabContent: {
    padding: 14,
    gap: 8,
    paddingBottom: 28,
  },
  vocabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 2,
    padding: 12,
    gap: 12,
  },
  vocabLeft: {
    gap: 2,
    maxWidth: '45%',
  },
  vocabWord: {
    fontSize: 20,
  },
  vocabReading: {
    fontSize: 12,
  },
  vocabRight: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 4,
  },
  vocabMeaning: {
    fontSize: 13,
    textAlign: 'right',
  },
});
