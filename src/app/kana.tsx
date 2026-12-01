import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { StrokeOrder } from '@/components/sumi/stroke-order';
import {
  HankoStamp,
  MicroLabel,
  SumiButton,
  WashiCard,
} from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { DAKUON, GOJUON, romajiOf, toKatakanaChar, YOON } from '@/data/kana-sumi';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { speakJapanese } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';

export default function SumiKanaScreen() {
  const { palette, t } = useSumiTheme();
  const ttsRate = useAppStore((s) => s.ttsRate);

  const [script, setScript] = useState<'hiragana' | 'katakana'>('hiragana');
  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const [drillOpen, setDrillOpen] = useState(false);

  const basicPool = useMemo(() => {
    const flat = GOJUON.flat().filter((x): x is string => Boolean(x));
    return script === 'katakana' ? flat.map(toKatakanaChar) : flat;
  }, [script]);

  const [drillChar, setDrillChar] = useState(() => basicPool[0]);
  const [drillInput, setDrillInput] = useState('');
  const [drillStreak, setDrillStreak] = useState(0);
  const [drillResult, setDrillResult] = useState<'ok' | 'miss' | null>(null);

  const pickNextDrill = () => {
    const next = basicPool[Math.floor(Math.random() * basicPool.length)];
    setDrillChar(next);
    setDrillInput('');
    setDrillResult(null);
  };

  const renderChar = (hira: string) =>
    script === 'katakana' ? toKatakanaChar(hira) : hira;

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={styles.container}>
      <Text style={[styles.jpHeading, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
        仮名 · {t.kana.title}
      </Text>
      <Text style={[styles.intro, { color: palette.inkSoft }]}>
        {t.kana.intro}
      </Text>

      <View style={styles.topControls}>
        {(
          [
            { key: 'hiragana', label: '平仮名 · Hiragana' },
            { key: 'katakana', label: '片仮名 · Katakana' },
          ] as const
        ).map((item) => {
          const active = script === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setScript(item.key)}
              style={[
                styles.scriptBtn,
                {
                  borderColor: active ? palette.ink : palette.inkLine,
                  backgroundColor: active ? palette.ink : 'transparent',
                },
              ]}>
              <Text
                style={{
                  color: active ? palette.paper : palette.inkSoft,
                  fontSize: 12,
                  fontWeight: '700',
                }}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <SumiButton
        label={`⚡ ${t.kana.drill} (${t.kana.start})`}
        tone="shu"
        onPress={() => {
          pickNextDrill();
          setDrillOpen(true);
        }}
      />

      {/* Gojuon */}
      <View style={styles.section}>
        <MicroLabel>{t.kana.gojuon}</MicroLabel>
        <View style={styles.rowsWrap}>
          {GOJUON.map((row, rIdx) => (
            <View key={rIdx} style={styles.row5}>
              {row.map((cell, cIdx) => {
                if (!cell) {
                  return <View key={cIdx} style={styles.emptyCell} />;
                }
                const ch = renderChar(cell);
                return (
                  <Pressable
                    key={ch}
                    onPress={() => {
                      setSelectedChar(ch);
                      speakJapanese(ch, ttsRate);
                    }}
                    style={[
                      styles.kanaCell,
                      {
                        backgroundColor: palette.paper2,
                        borderColor: palette.inkLine,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.kanaGlyph,
                        { color: palette.ink, fontFamily: SumiFonts.kyokasho },
                      ]}>
                      {ch}
                    </Text>
                    <Text style={[styles.kanaRomaji, { color: palette.inkFaint }]}>
                      {romajiOf(ch)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      {/* Dakuon */}
      <View style={styles.section}>
        <MicroLabel>{t.kana.dakuon}</MicroLabel>
        <View style={styles.rowsWrap}>
          {DAKUON.map((row, rIdx) => (
            <View key={rIdx} style={styles.row5}>
              {row.map((cell) => {
                const ch = renderChar(cell);
                return (
                  <Pressable
                    key={ch}
                    onPress={() => {
                      setSelectedChar(ch);
                      speakJapanese(ch, ttsRate);
                    }}
                    style={[
                      styles.kanaCell,
                      {
                        backgroundColor: palette.paper2,
                        borderColor: palette.inkLine,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.kanaGlyph,
                        { color: palette.ink, fontFamily: SumiFonts.kyokasho },
                      ]}>
                      {ch}
                    </Text>
                    <Text style={[styles.kanaRomaji, { color: palette.inkFaint }]}>
                      {romajiOf(ch)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      {/* Yoon */}
      <View style={styles.section}>
        <MicroLabel>{t.kana.yoon}</MicroLabel>
        <View style={styles.rowsWrap}>
          {YOON.map((row, rIdx) => (
            <View key={rIdx} style={styles.row3}>
              {row.map((cell) => {
                const ch = renderChar(cell);
                return (
                  <Pressable
                    key={ch}
                    onPress={() => {
                      setSelectedChar(ch);
                      speakJapanese(ch, ttsRate);
                    }}
                    style={[
                      styles.kanaCell,
                      {
                        backgroundColor: palette.paper2,
                        borderColor: palette.inkLine,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.kanaGlyphSmall,
                        { color: palette.ink, fontFamily: SumiFonts.kyokasho },
                      ]}>
                      {ch}
                    </Text>
                    <Text style={[styles.kanaRomaji, { color: palette.inkFaint }]}>
                      {romajiOf(ch)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      {/* Stroke Preview Modal */}
      <Modal
        visible={Boolean(selectedChar)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedChar(null)}>
        <Pressable
          onPress={() => setSelectedChar(null)}
          style={styles.backdrop}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.modalCard,
              { backgroundColor: palette.paper, borderColor: palette.inkLine },
            ]}>
            {selectedChar ? (
              <>
                <MicroLabel>{`${script.toUpperCase()} · ${romajiOf(selectedChar)}`}</MicroLabel>
                <View style={{ alignItems: 'center', marginVertical: 10 }}>
                  <StrokeOrder char={selectedChar} size={190} />
                </View>
                <View style={styles.modalActions}>
                  <SumiButton
                    label={`🔊 ${t.item.listen}`}
                    tone="ink"
                    onPress={() => speakJapanese(selectedChar, ttsRate)}
                    style={{ flex: 1 }}
                  />
                  <SumiButton
                    label="✕"
                    tone="ghost"
                    onPress={() => setSelectedChar(null)}
                  />
                </View>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Speed Drill Modal */}
      <Modal
        visible={drillOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setDrillOpen(false)}>
        <View style={styles.backdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.paper, borderColor: palette.inkLine },
            ]}>
            <View style={styles.drillTop}>
              <MicroLabel>{`${t.kana.drill} · ${drillStreak} ${t.kana.streak}`}</MicroLabel>
              <Pressable onPress={() => setDrillOpen(false)}>
                <Text style={{ color: palette.inkFaint, fontSize: 18 }}>✕</Text>
              </Pressable>
            </View>

            <Text
              style={[
                styles.drillChar,
                { color: palette.ink, fontFamily: SumiFonts.kyokasho },
              ]}>
              {drillChar}
            </Text>

            <TextInput
              value={drillInput}
              onChangeText={setDrillInput}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="romaji (ka, shi, tsu...)"
              placeholderTextColor={palette.inkFaint}
              onSubmitEditing={() => {
                const expected = romajiOf(drillChar);
                const ok =
                  drillInput.trim().toLowerCase() === expected ||
                  (expected === 'wo' && drillInput.trim().toLowerCase() === 'o');
                setDrillResult(ok ? 'ok' : 'miss');
                setDrillStreak((s) => (ok ? s + 1 : 0));
                speakJapanese(drillChar, ttsRate);
              }}
              style={[
                styles.drillInput,
                { color: palette.ink, borderBottomColor: palette.inkLine },
              ]}
            />

            {drillResult ? (
              <View style={styles.drillFeedback}>
                <HankoStamp
                  text={drillResult === 'ok' ? '○' : `× ${romajiOf(drillChar)}`}
                  tone={drillResult === 'ok' ? 'matcha' : 'shu'}
                />
                <SumiButton
                  label={`${t.learn.next} →`}
                  tone="shu"
                  onPress={pickNextDrill}
                  style={{ flex: 1 }}
                />
              </View>
            ) : (
              <SumiButton
                label={t.review.check}
                tone="ink"
                disabled={!drillInput.trim()}
                onPress={() => {
                  const expected = romajiOf(drillChar);
                  const ok =
                    drillInput.trim().toLowerCase() === expected ||
                    (expected === 'wo' && drillInput.trim().toLowerCase() === 'o');
                  setDrillResult(ok ? 'ok' : 'miss');
                  setDrillStreak((s) => (ok ? s + 1 : 0));
                  speakJapanese(drillChar, ttsRate);
                }}
              />
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  jpHeading: {
    fontSize: 22,
  },
  intro: {
    fontSize: 13,
    lineHeight: 19,
  },
  topControls: {
    flexDirection: 'row',
    gap: 8,
  },
  scriptBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 2,
    paddingVertical: 10,
    alignItems: 'center',
  },
  section: {
    gap: 8,
    marginTop: 6,
  },
  rowsWrap: {
    gap: 6,
  },
  row5: {
    flexDirection: 'row',
    gap: 6,
  },
  row3: {
    flexDirection: 'row',
    gap: 6,
  },
  emptyCell: {
    flex: 1,
  },
  kanaCell: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 2,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 2,
  },
  kanaGlyph: {
    fontSize: 22,
  },
  kanaGlyphSmall: {
    fontSize: 19,
  },
  kanaRomaji: {
    fontSize: 10,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderWidth: 1,
    borderRadius: 2,
    padding: 18,
    gap: 12,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
  },
  drillTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  drillChar: {
    fontSize: 64,
    textAlign: 'center',
    marginVertical: 8,
  },
  drillInput: {
    borderBottomWidth: 2,
    paddingVertical: 8,
    fontSize: 18,
    textAlign: 'center',
  },
  drillFeedback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
