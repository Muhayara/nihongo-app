import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  MicroLabel,
  SumiButton,
  WashiCard,
} from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { savePreference } from '@/db/repositories';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { getGeminiApiKey, saveGeminiApiKey } from '@/services/gemini-analyzer';
import { speakJapanese } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';
import { LEVELS, Level } from '@/types/sumi';

export default function SumiSettingsScreen() {
  const { palette, lang, paperTheme, t } = useSumiTheme();

  const sumiSettings = useAppStore((s) => s.sumiSettings);
  const updateSumiSettings = useAppStore((s) => s.updateSumiSettings);
  const setLang = useAppStore((s) => s.setLang);
  const setPaperTheme = useAppStore((s) => s.setPaperTheme);
  const resetSumiProgress = useAppStore((s) => s.resetSumiProgress);

  const showFurigana = useAppStore((s) => s.showFurigana);
  const showRomaji = useAppStore((s) => s.showRomaji);
  const showSopColors = useAppStore((s) => s.showSopColors);
  const ttsRate = useAppStore((s) => s.ttsRate);
  const hasGeminiKey = useAppStore((s) => s.hasGeminiKey);
  const setPreferences = useAppStore((s) => s.setPreferences);
  const setHasGeminiKey = useAppStore((s) => s.setHasGeminiKey);

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [keyStatus, setKeyStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getGeminiApiKey().then((k) => {
      if (active && k) setApiKeyInput(k);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleLevel = (lv: Level) => {
    const has = sumiSettings.levels.includes(lv);
    if (has && sumiSettings.levels.length === 1) return;
    const next = has
      ? sumiSettings.levels.filter((x) => x !== lv)
      : [...sumiSettings.levels, lv].sort((a, b) => b - a);
    updateSumiSettings({ levels: next });
  };

  const updateBoolPref = async (
    prefKey: 'showFurigana' | 'showRomaji' | 'showSopColors',
    dbKey: 'show_furigana' | 'show_romaji' | 'show_sop_colors',
    value: boolean
  ) => {
    setPreferences({ [prefKey]: value });
    await savePreference(dbKey, String(value));
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={styles.container}>
      {/* Study Settings (SUMI) */}
      <WashiCard>
        <MicroLabel>{`学習 · ${t.settings.study}`}</MicroLabel>

        <Text style={[styles.rowLabel, { color: palette.ink }]}>
          {t.settings.dailyNew}
        </Text>
        <View style={styles.segRow}>
          {[5, 10, 15, 20].map((n) => {
            const active = sumiSettings.dailyNew === n;
            return (
              <Pressable
                key={n}
                onPress={() => updateSumiSettings({ dailyNew: n })}
                style={[
                  styles.segBtn,
                  {
                    borderColor: active ? palette.ink : palette.inkLine,
                    backgroundColor: active ? palette.ink : 'transparent',
                  },
                ]}>
                <Text style={{ color: active ? palette.paper : palette.inkSoft, fontWeight: '700' }}>
                  {n}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.rowLabel, { color: palette.ink }]}>
          {t.settings.batch}
        </Text>
        <View style={styles.segRow}>
          {[3, 5, 8, 10].map((b) => {
            const active = sumiSettings.batch === b;
            return (
              <Pressable
                key={b}
                onPress={() => updateSumiSettings({ batch: b })}
                style={[
                  styles.segBtn,
                  {
                    borderColor: active ? palette.ink : palette.inkLine,
                    backgroundColor: active ? palette.ink : 'transparent',
                  },
                ]}>
                <Text style={{ color: active ? palette.paper : palette.inkSoft, fontWeight: '700' }}>
                  {b}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.rowLabel, { color: palette.ink }]}>
          {t.settings.levels}
        </Text>
        <View style={styles.segRow}>
          {LEVELS.map((lv) => {
            const active = sumiSettings.levels.includes(lv);
            return (
              <Pressable
                key={lv}
                onPress={() => toggleLevel(lv)}
                style={[
                  styles.segBtn,
                  {
                    borderColor: active ? palette.shu : palette.inkLine,
                    backgroundColor: active ? palette.shu : 'transparent',
                  },
                ]}>
                <Text style={{ color: active ? palette.paper : palette.inkSoft, fontWeight: '700' }}>
                  N{lv}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.rowLabel, { color: palette.ink }]}>
          {t.settings.reviewMode}
        </Text>
        <View style={styles.segRow}>
          {(
            [
              { key: 'typed', label: t.settings.typed },
              { key: 'flash', label: t.settings.flash },
            ] as const
          ).map((m) => {
            const active = sumiSettings.reviewMode === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => updateSumiSettings({ reviewMode: m.key })}
                style={[
                  styles.segBtnWide,
                  {
                    borderColor: active ? palette.ink : palette.inkLine,
                    backgroundColor: active ? palette.ink : 'transparent',
                  },
                ]}>
                <Text style={{ color: active ? palette.paper : palette.inkSoft, fontWeight: '700', fontSize: 12 }}>
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.switchRow}>
          <Text style={[styles.switchText, { color: palette.ink }]}>
            {t.settings.autoAudio}
          </Text>
          <Switch
            value={sumiSettings.autoAudio}
            onValueChange={(v) => updateSumiSettings({ autoAudio: v })}
          />
        </View>
      </WashiCard>

      {/* Look & Language */}
      <WashiCard>
        <MicroLabel>{`見た目 · ${t.settings.look}`}</MicroLabel>

        <Text style={[styles.rowLabel, { color: palette.ink }]}>
          {t.settings.theme}
        </Text>
        <View style={styles.segRow}>
          {(
            [
              { key: 'washi', label: t.settings.washi },
              { key: 'yoru', label: t.settings.yoru },
              { key: 'auto', label: t.settings.auto },
            ] as const
          ).map((item) => {
            const active = paperTheme === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setPaperTheme(item.key)}
                style={[
                  styles.segBtnWide,
                  {
                    borderColor: active ? palette.shu : palette.inkLine,
                    backgroundColor: active ? palette.shu : 'transparent',
                  },
                ]}>
                <Text style={{ color: active ? palette.paper : palette.inkSoft, fontSize: 11, fontWeight: '700' }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.rowLabel, { color: palette.ink }]}>
          {t.settings.language}
        </Text>
        <View style={styles.segRow}>
          {(
            [
              { key: 'id', label: 'Bahasa Indonesia' },
              { key: 'en', label: 'English' },
            ] as const
          ).map((item) => {
            const active = lang === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setLang(item.key)}
                style={[
                  styles.segBtnWide,
                  {
                    borderColor: active ? palette.ink : palette.inkLine,
                    backgroundColor: active ? palette.ink : 'transparent',
                  },
                ]}>
                <Text style={{ color: active ? palette.paper : palette.inkSoft, fontSize: 12, fontWeight: '700' }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </WashiCard>

      {/* Sentence Dissection & AI */}
      <WashiCard>
        <MicroLabel>{`文解析 · ${t.settings.sentenceSection}`}</MicroLabel>

        <View style={styles.switchRow}>
          <Text style={[styles.switchText, { color: palette.ink }]}>
            {t.settings.furigana}
          </Text>
          <Switch
            value={showFurigana}
            onValueChange={(v) => updateBoolPref('showFurigana', 'show_furigana', v)}
          />
        </View>

        <View style={styles.switchRow}>
          <Text style={[styles.switchText, { color: palette.ink }]}>
            {t.settings.romaji}
          </Text>
          <Switch
            value={showRomaji}
            onValueChange={(v) => updateBoolPref('showRomaji', 'show_romaji', v)}
          />
        </View>

        <View style={styles.switchRow}>
          <Text style={[styles.switchText, { color: palette.ink }]}>
            {t.settings.sopColors}
          </Text>
          <Switch
            value={showSopColors}
            onValueChange={(v) => updateBoolPref('showSopColors', 'show_sop_colors', v)}
          />
        </View>

        <Text style={[styles.rowLabel, { color: palette.ink }]}>
          {t.settings.ttsRate}
        </Text>
        <View style={styles.segRow}>
          {([1.0, 0.75] as const).map((r) => {
            const active = ttsRate === r;
            return (
              <Pressable
                key={r}
                onPress={async () => {
                  setPreferences({ ttsRate: r });
                  await savePreference('tts_rate', String(r));
                }}
                style={[
                  styles.segBtnWide,
                  {
                    borderColor: active ? palette.ink : palette.inkLine,
                    backgroundColor: active ? palette.ink : 'transparent',
                  },
                ]}>
                <Text style={{ color: active ? palette.paper : palette.inkSoft, fontWeight: '700', fontSize: 12 }}>
                  {r === 1.0 ? '⚡ 1.0x' : '🐢 0.75x'}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => speakJapanese('私は毎日日本語を勉強します。', ttsRate)}
            style={[styles.segBtn, { borderColor: palette.inkLine }]}>
            <Text style={{ color: palette.shu, fontWeight: '700', fontSize: 12 }}>
              🔊 {t.settings.test}
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.rowLabel, { color: palette.ink }]}>
          {t.settings.geminiKey} ({hasGeminiKey ? 'OK' : 'Empty'})
        </Text>
        <TextInput
          value={apiKeyInput}
          onChangeText={setApiKeyInput}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="AIzaSy..."
          placeholderTextColor={palette.inkFaint}
          style={[
            styles.keyInput,
            {
              color: palette.ink,
              borderColor: palette.inkLine,
              backgroundColor: palette.paper,
            },
          ]}
        />
        <View style={styles.segRow}>
          <SumiButton
            label={t.settings.saveKey}
            tone="ink"
            onPress={async () => {
              await saveGeminiApiKey(apiKeyInput);
              const saved = Boolean(apiKeyInput.trim());
              setHasGeminiKey(saved);
              setKeyStatus(saved ? 'Saved locally.' : 'Cleared.');
            }}
            style={{ flex: 1 }}
          />
          {apiKeyInput ? (
            <SumiButton
              label={t.settings.clearKey}
              tone="ghost"
              onPress={async () => {
                setApiKeyInput('');
                await saveGeminiApiKey('');
                setHasGeminiKey(false);
                setKeyStatus('Cleared.');
              }}
            />
          ) : null}
        </View>
        {keyStatus ? (
          <Text style={{ color: palette.matcha, fontSize: 12, marginTop: 4 }}>
            {keyStatus}
          </Text>
        ) : null}
      </WashiCard>

      {/* Reset & Credits */}
      <WashiCard>
        <SumiButton
          label={t.settings.reset}
          tone="shu"
          onPress={() =>
            Alert.alert(t.settings.reset, t.settings.resetConfirm, [
              { text: t.settings.cancel, style: 'cancel' },
              { text: 'OK', style: 'destructive', onPress: resetSumiProgress },
            ])
          }
        />
        <Text style={[styles.creditText, { color: palette.inkFaint, fontFamily: SumiFonts.sans }]}>
          墨 SUMI Mobile + 文解析 · Built by Muhayara · KANJIDIC & KanjiVG
        </Text>
      </WashiCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 36,
  },
  rowLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
  },
  segRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  segBtn: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  segBtnWide: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  switchText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  keyInput: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 8,
  },
  creditText: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 16,
  },
});
