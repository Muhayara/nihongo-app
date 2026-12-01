import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  HankoStamp,
  MicroLabel,
  SumiButton,
  SumiTopBar,
  WashiCard,
} from '@/components/sumi/sumi-ui';
import { WritingPad } from '@/components/sumi/writing-pad';
import { SumiFonts } from '@/constants/sumi-theme';
import { getStrokesForChar, getSumiDataset } from '@/data/sumi-dataset';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { StrokeResult } from '@/lib/stroke-math';
import { searchWritableCharacters } from '@/lib/sumi-search';
import { speakJapanese } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';

const STARTERS = ['水', '火', '木', '山', '川', '人', '日', '月', 'あ', 'カ'];

export default function SumiWriteScreen() {
  const { char: paramChar } = useLocalSearchParams<{ char?: string }>();
  const { width } = useWindowDimensions();
  const { palette, t } = useSumiTheme();
  const data = useMemo(() => getSumiDataset(), []);

  const cards = useAppStore((s) => s.cards);
  const writing = useAppStore((s) => s.writing);
  const logWriting = useAppStore((s) => s.logWriting);
  const ttsRate = useAppStore((s) => s.ttsRate);

  const [activeChar, setActiveChar] = useState(paramChar || '水');
  const [query, setQuery] = useState('');
  const [guide, setGuide] = useState(true);
  const [hintCount, setHintCount] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (paramChar && getStrokesForChar(paramChar)) {
      setActiveChar(paramChar);
      setResetKey((k) => k + 1);
      setCompleted(false);
      setStatusMsg(null);
      setHintCount(0);
    }
  }, [paramChar]);

  const strokes = useMemo(() => getStrokesForChar(activeChar), [activeChar]);
  const kanjiMeta = data.kanjiByChar.get(activeChar);
  const padSize = Math.min(width - 48, 330);

  const learnedKanji = useMemo(
    () =>
      Object.keys(cards)
        .filter((k) => k.startsWith('k:'))
        .map((k) => k.slice(2))
        .filter((c) => Boolean(getStrokesForChar(c)))
        .slice(0, 12),
    [cards]
  );

  const searchResults = useMemo(
    () => (query.trim() ? searchWritableCharacters(query, data, 12) : []),
    [data, query]
  );

  const selectCharacter = (c: string) => {
    if (!getStrokesForChar(c)) return;
    setActiveChar(c);
    setResetKey((k) => k + 1);
    setHintCount(0);
    setCompleted(false);
    setStatusMsg(null);
  };

  const handleStrokeResult = (res: StrokeResult) => {
    if (res === 'ok') {
      setStatusMsg(null);
    } else if (res === 'direction') {
      setStatusMsg(t.write.wrongDir);
    } else {
      setStatusMsg(t.write.tryAgain);
    }
  };

  const handleComplete = () => {
    setCompleted(true);
    setStatusMsg(t.write.done);
    logWriting(activeChar);
  };

  const quickList = learnedKanji.length > 0 ? learnedKanji : STARTERS;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.root, { backgroundColor: palette.paper }]}>
      <SumiTopBar title={t.write.title} />

      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled">
        <View style={styles.titleBlock}>
          <Text style={[styles.jpHeading, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
            書道 · {t.write.title}
          </Text>
          <Text style={[styles.intro, { color: palette.inkSoft }]}>
            {t.write.intro}
          </Text>
        </View>

        {/* Character Info Header */}
        <WashiCard>
          <View style={styles.charHeader}>
            <Text style={[styles.bigChar, { color: palette.ink, fontFamily: SumiFonts.kyokasho }]}>
              {activeChar}
            </Text>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[styles.charMeaning, { color: palette.ink, fontFamily: SumiFonts.sansBold }]}>
                {kanjiMeta ? kanjiMeta.m.slice(0, 3).join(', ') : activeChar}
              </Text>
              <Text style={[styles.charSub, { color: palette.inkSoft }]}>
                {strokes ? `${strokes.s.length} ${t.item.strokes}` : ''}
                {writing[activeChar] ? ` · ${t.write.written}: ${writing[activeChar]}×` : ''}
              </Text>
            </View>
            {completed ? (
              <HankoStamp text="花丸" tone="shu" />
            ) : (
              <Pressable
                onPress={() => speakJapanese(activeChar, ttsRate)}
                style={[styles.listenBtn, { borderColor: palette.inkLine }]}>
                <Text style={{ color: palette.inkSoft, fontSize: 12 }}>🔊</Text>
              </Pressable>
            )}
          </View>

          <View style={{ marginTop: 12, alignItems: 'center' }}>
            {strokes ? (
              <WritingPad
                strokes={strokes}
                size={padSize}
                guide={guide}
                hintRequested={hintCount}
                resetKey={resetKey}
                onStroke={handleStrokeResult}
                onComplete={handleComplete}
              />
            ) : (
              <Text style={{ color: palette.inkFaint }}>No stroke data for {activeChar}</Text>
            )}
          </View>

          {statusMsg ? (
            <Text
              style={[
                styles.statusText,
                { color: completed ? palette.matcha : palette.shu },
              ]}>
              {statusMsg}
            </Text>
          ) : null}

          <View style={styles.controlsRow}>
            <SumiButton
              label={t.write.clear}
              tone="ghost"
              onPress={() => {
                setResetKey((k) => k + 1);
                setCompleted(false);
                setStatusMsg(null);
                setHintCount(0);
              }}
              style={{ flex: 1 }}
            />
            <SumiButton
              label={t.write.hint}
              tone="ghost"
              onPress={() => setHintCount((h) => h + 1)}
              style={{ flex: 1 }}
            />
            <SumiButton
              label={`${t.write.ghost}: ${guide ? 'ON' : 'OFF'}`}
              tone={guide ? 'ink' : 'ghost'}
              onPress={() => setGuide((g) => !g)}
              style={{ flex: 1 }}
            />
          </View>
        </WashiCard>

        {/* Character Picker & Search */}
        <WashiCard>
          <MicroLabel>{t.write.pick}</MicroLabel>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.write.pickPlaceholder}
            placeholderTextColor={palette.inkFaint}
            style={[
              styles.searchInput,
              {
                color: palette.ink,
                borderColor: palette.inkLine,
                backgroundColor: palette.paper,
              },
            ]}
          />

          <View style={styles.chipGrid}>
            {(query.trim() ? searchResults.map((r) => r.char) : quickList).map((c) => {
              const active = c === activeChar;
              return (
                <Pressable
                  key={c}
                  onPress={() => selectCharacter(c)}
                  style={[
                    styles.pickChip,
                    {
                      borderColor: active ? palette.shu : palette.inkLine,
                      backgroundColor: active ? palette.shu : palette.paper,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.pickChar,
                      {
                        color: active ? palette.paper : palette.ink,
                        fontFamily: SumiFonts.kyokasho,
                      },
                    ]}>
                    {c}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {query.trim() && searchResults.length === 0 ? (
            <Text style={{ color: palette.inkFaint, fontSize: 12, marginTop: 8 }}>
              {t.write.noMatch}
            </Text>
          ) : null}
        </WashiCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  titleBlock: {
    gap: 2,
  },
  jpHeading: {
    fontSize: 22,
  },
  intro: {
    fontSize: 12,
    lineHeight: 18,
  },
  charHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bigChar: {
    fontSize: 44,
    lineHeight: 50,
  },
  charMeaning: {
    fontSize: 15,
  },
  charSub: {
    fontSize: 12,
  },
  listenBtn: {
    borderWidth: 1,
    borderRadius: 999,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    marginTop: 8,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  pickChip: {
    borderWidth: 1,
    borderRadius: 2,
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickChar: {
    fontSize: 24,
  },
});
