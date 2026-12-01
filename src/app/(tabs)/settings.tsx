import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';

import { savePreference } from '@/db/repositories';
import { getGeminiApiKey, saveGeminiApiKey } from '@/services/gemini-analyzer';
import { speakJapanese } from '@/services/tts-service';
import { useAppStore } from '@/store/use-app-store';

export default function SettingsScreen() {
  const isDark = useColorScheme() === 'dark';

  const showFurigana = useAppStore((s) => s.showFurigana);
  const showRomaji = useAppStore((s) => s.showRomaji);
  const showSopColors = useAppStore((s) => s.showSopColors);
  const ttsRate = useAppStore((s) => s.ttsRate);
  const hasGeminiKey = useAppStore((s) => s.hasGeminiKey);
  const setPreferences = useAppStore((s) => s.setPreferences);
  const setHasGeminiKey = useAppStore((s) => s.setHasGeminiKey);

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const existing = await getGeminiApiKey();
      if (!active || !existing) return;
      setApiKeyInput(existing);
    })();
    return () => {
      active = false;
    };
  }, []);

  const updateBoolPref = async (
    prefKey: 'showFurigana' | 'showRomaji' | 'showSopColors',
    dbKey: 'show_furigana' | 'show_romaji' | 'show_sop_colors',
    value: boolean
  ) => {
    setPreferences({ [prefKey]: value });
    await savePreference(dbKey, String(value));
  };

  const updateRate = async (rate: 0.75 | 1.0) => {
    setPreferences({ ttsRate: rate });
    await savePreference('tts_rate', String(rate));
  };

  const handleSaveKey = async () => {
    await saveGeminiApiKey(apiKeyInput);
    const saved = Boolean(apiKeyInput.trim());
    setHasGeminiKey(saved);
    setStatusMsg(
      saved
        ? 'Gemini API Key tersimpan aman di perangkat.'
        : 'Gemini API Key dihapus.'
    );
  };

  return (
    <ScrollView
      style={{ backgroundColor: isDark ? '#020617' : '#F8FAFC' }}
      contentContainerStyle={styles.container}>
      {/* Tampilan Teks */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            borderColor: isDark ? '#1E293B' : '#E2E8F0',
          },
        ]}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          Tampilan Teks Jepang (Default)
        </Text>

        <View style={styles.switchRow}>
          <View style={styles.switchMeta}>
            <Text style={[styles.rowTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
              Tampilkan Furigana
            </Text>
            <Text style={[styles.rowSub, { color: isDark ? '#94A3B8' : '#64748B' }]}>
              Bacaan Hiragana kecil di atas Kanji (disarankan ON)
            </Text>
          </View>
          <Switch
            value={showFurigana}
            onValueChange={(v) => updateBoolPref('showFurigana', 'show_furigana', v)}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchMeta}>
            <Text style={[styles.rowTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
              Tampilkan Romaji di Kalimat
            </Text>
            <Text style={[styles.rowSub, { color: isDark ? '#94A3B8' : '#64748B' }]}>
              Default OFF agar terbiasa membaca Hiragana/Katakana
            </Text>
          </View>
          <Switch
            value={showRomaji}
            onValueChange={(v) => updateBoolPref('showRomaji', 'show_romaji', v)}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchMeta}>
            <Text style={[styles.rowTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
              Warna Struktur S-O-P
            </Text>
            <Text style={[styles.rowSub, { color: isDark ? '#94A3B8' : '#64748B' }]}>
              Warnai Subjek, Objek, Keterangan, dan Predikat
            </Text>
          </View>
          <Switch
            value={showSopColors}
            onValueChange={(v) => updateBoolPref('showSopColors', 'show_sop_colors', v)}
          />
        </View>
      </View>

      {/* Audio TTS */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            borderColor: isDark ? '#1E293B' : '#E2E8F0',
          },
        ]}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          Audio Pelafalan (Offline TTS)
        </Text>
        <View style={styles.rateRow}>
          {([1.0, 0.75] as const).map((r) => {
            const active = ttsRate === r;
            return (
              <Pressable
                key={r}
                onPress={() => updateRate(r)}
                style={[
                  styles.rateBtn,
                  {
                    backgroundColor: active ? '#2563EB' : isDark ? '#1E293B' : '#F1F5F9',
                  },
                ]}>
                <Text style={[styles.rateText, { color: active ? '#FFFFFF' : isDark ? '#CBD5E1' : '#334155' }]}>
                  {r === 1.0 ? '⚡ 1.0x Normal' : '🐢 0.75x Lambat'}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          onPress={() => speakJapanese('私は毎日日本語を勉強します。', ttsRate)}
          style={[styles.testSpeakBtn, { borderColor: isDark ? '#334155' : '#CBD5E1' }]}>
          <Ionicons name="volume-high" size={18} color="#2563EB" />
          <Text style={[styles.testSpeakText, { color: isDark ? '#93C5FD' : '#2563EB' }]}>
            Tes Suara Bahasa Jepang
          </Text>
        </Pressable>
      </View>

      {/* Gemini BYOK */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            borderColor: isDark ? '#1E293B' : '#E2E8F0',
          },
        ]}>
        <View style={styles.keyHeader}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
            Gemini API Key (BYOK)
          </Text>
          <View
            style={[
              styles.keyStatus,
              { backgroundColor: hasGeminiKey ? '#DCFCE7' : '#FEF3C7' },
            ]}>
            <Text
              style={{
                fontSize: 11,
                fontWeight: '800',
                color: hasGeminiKey ? '#15803D' : '#B45309',
              }}>
              {hasGeminiKey ? 'Aktif' : 'Belum diisi'}
            </Text>
          </View>
        </View>
        <Text style={[styles.rowSub, { color: isDark ? '#94A3B8' : '#64748B' }]}>
          Key disimpan terenkripsi lokal di perangkat (SecureStore) dan hanya dipakai saat fitur Bedah Kalimat AI dijalankan.
        </Text>
        <TextInput
          value={apiKeyInput}
          onChangeText={setApiKeyInput}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="AIzaSy..."
          placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
          style={[
            styles.keyInput,
            {
              backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
              borderColor: isDark ? '#334155' : '#CBD5E1',
              color: isDark ? '#F8FAFC' : '#0F172A',
            },
          ]}
        />
        <View style={styles.keyBtns}>
          <Pressable onPress={handleSaveKey} style={styles.saveKeyBtn}>
            <Text style={styles.saveKeyText}>Simpan Key</Text>
          </Pressable>
          {apiKeyInput ? (
            <Pressable
              onPress={async () => {
                setApiKeyInput('');
                await saveGeminiApiKey('');
                setHasGeminiKey(false);
                setStatusMsg('API Key dihapus dari perangkat.');
              }}
              style={[styles.clearKeyBtn, { borderColor: '#EF4444' }]}>
              <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 13 }}>Hapus</Text>
            </Pressable>
          ) : null}
        </View>
        {statusMsg ? (
          <Text style={[styles.statusMsg, { color: isDark ? '#86EFAC' : '#15803D' }]}>
            {statusMsg}
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  sectionCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchMeta: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  rateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  rateBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  rateText: {
    fontSize: 13,
    fontWeight: '800',
  },
  testSpeakBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
  },
  testSpeakText: {
    fontSize: 13,
    fontWeight: '700',
  },
  keyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  keyStatus: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  keyInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  keyBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  saveKeyBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveKeyText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  clearKeyBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  statusMsg: {
    fontSize: 12,
    fontWeight: '700',
  },
});
