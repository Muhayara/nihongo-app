import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';

import { analyzeJapaneseWithGemini } from '@/services/gemini-analyzer';
import { useAppStore } from '@/store/use-app-store';

const SAMPLES = [
  'すみません、Wi-Fiのパスワードは何ですか。',
  '明日、東京駅で友達とコーヒーを飲みます。',
  'A: ネットワークの調子はどうですか。\nB: 今は問題ありません。大丈夫です。',
];

export default function AnalyzeScreen() {
  const isDark = useColorScheme() === 'dark';
  const router = useRouter();
  const hasGeminiKey = useAppStore((s) => s.hasGeminiKey);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAnalyze = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const result = await analyzeJapaneseWithGemini(inputText);
      bumpDataRevision();
      if (result.conversationId) {
        router.replace(`/conversation/${result.conversationId}`);
      } else {
        router.replace(`/dissect/${result.firstSentenceId}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat menganalisis.';
      if (msg === 'NO_API_KEY') {
        setErrorMsg('Gemini API Key belum diatur. Buka tab Pengaturan untuk memasukkan API Key kamu.');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: isDark ? '#020617' : '#F8FAFC' }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      <View
        style={[
          styles.infoCard,
          {
            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            borderColor: isDark ? '#1E293B' : '#E2E8F0',
          },
        ]}>
        <Text style={[styles.title, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          Bedah Kalimat / Percakapan Bebas
        </Text>
        <Text style={[styles.subtitle, { color: isDark ? '#94A3B8' : '#475569' }]}>
          Tempel kalimat Jepang atau dialog multi-baris dari buku, anime, atau kerjaan. Gemini AI bakal memecah bacaan Kanji, partikel (は/に/が/を), konjugasi, dan struktur S-O-P lalu menyimpannya ke cache offline.
        </Text>
      </View>

      {!hasGeminiKey ? (
        <View
          style={[
            styles.warningCard,
            {
              backgroundColor: isDark ? '#451A03' : '#FEF3C7',
              borderColor: isDark ? '#B45309' : '#FCD34D',
            },
          ]}>
          <Ionicons name="key-outline" size={20} color={isDark ? '#FDE68A' : '#B45309'} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.warnTitle, { color: isDark ? '#FEF3C7' : '#92400E' }]}>
              Gemini API Key belum dipasang
            </Text>
            <Text style={[styles.warnBody, { color: isDark ? '#FDE68A' : '#B45309' }]}>
              Masukkan API Key Gemini gratis/pribadi (BYOK) di Pengaturan untuk memakai fitur bedah AI.
            </Text>
          </View>
          <Link href="/settings" asChild>
            <Pressable style={styles.warnBtn}>
              <Text style={styles.warnBtnText}>Atur</Text>
            </Pressable>
          </Link>
        </View>
      ) : null}

      <View style={styles.inputSection}>
        <Text style={[styles.label, { color: isDark ? '#CBD5E1' : '#334155' }]}>
          Kalimat atau Dialog Bahasa Jepang
        </Text>
        <TextInput
          multiline
          numberOfLines={5}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Contoh: 私は毎日日本語を勉強します。"
          placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
          style={[
            styles.textArea,
            {
              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
              borderColor: isDark ? '#334155' : '#CBD5E1',
              color: isDark ? '#F8FAFC' : '#0F172A',
            },
          ]}
        />
      </View>

      <View style={styles.samplesSection}>
        <Text style={[styles.label, { color: isDark ? '#94A3B8' : '#64748B' }]}>
          Contoh Cepat (tap untuk isi):
        </Text>
        {SAMPLES.map((sample, idx) => (
          <Pressable
            key={idx}
            onPress={() => setInputText(sample)}
            style={[
              styles.sampleChip,
              {
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderColor: isDark ? '#1E293B' : '#E2E8F0',
              },
            ]}>
            <Text style={[styles.sampleText, { color: isDark ? '#E2E8F0' : '#1E293B' }]}>
              {sample}
            </Text>
          </Pressable>
        ))}
      </View>

      {errorMsg ? (
        <View
          style={[
            styles.errorBox,
            { backgroundColor: isDark ? '#7F1D1D' : '#FEE2E2' },
          ]}>
          <Text style={[styles.errorText, { color: isDark ? '#FCA5A5' : '#B91C1C' }]}>
            {errorMsg}
          </Text>
        </View>
      ) : null}

      <Pressable
        disabled={loading || !inputText.trim()}
        onPress={handleAnalyze}
        style={[
          styles.submitBtn,
          (loading || !inputText.trim()) && styles.submitDisabled,
        ]}>
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Ionicons name="sparkles" size={18} color="#FFFFFF" />
        )}
        <Text style={styles.submitText}>
          {loading ? 'Membedah Kalimat...' : 'Bedah Sekarang dengan AI'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  infoCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  warnTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  warnBody: {
    fontSize: 12,
    lineHeight: 17,
  },
  warnBtn: {
    backgroundColor: '#D97706',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  warnBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  inputSection: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    minHeight: 120,
    textAlignVertical: 'top',
    fontSize: 16,
    lineHeight: 24,
  },
  samplesSection: {
    gap: 8,
  },
  sampleChip: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  sampleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  errorBox: {
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    borderRadius: 14,
    paddingVertical: 15,
  },
  submitDisabled: {
    opacity: 0.5,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
