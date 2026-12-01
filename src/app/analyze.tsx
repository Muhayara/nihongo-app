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
} from 'react-native';

import { MicroLabel, SumiButton, WashiCard } from '@/components/sumi/sumi-ui';
import { SumiFonts } from '@/constants/sumi-theme';
import { useSumiTheme } from '@/hooks/use-sumi-theme';
import { analyzeJapaneseWithGemini } from '@/services/gemini-analyzer';
import { useAppStore } from '@/store/use-app-store';

const SAMPLES = [
  'すみません、Wi-Fiのパスワードは何ですか。',
  '明日、東京駅で友達とコーヒーを飲みます。',
  'A: ネットワークの調子はどうですか。\nB: 今は問題ありません。大丈夫です。',
];

export default function AnalyzeScreen() {
  const { palette } = useSumiTheme();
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
      const msg =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menganalisis.';
      if (msg === 'NO_API_KEY') {
        setErrorMsg(
          'Gemini API Key belum diatur. Buka Pengaturan (設) untuk memasukkan API Key kamu.'
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.paper }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      <WashiCard watermark="解">
        <MicroLabel>AI · Gemini Sentence Analyzer</MicroLabel>
        <Text style={[styles.title, { color: palette.ink, fontFamily: SumiFonts.minchoBold }]}>
          Bedah Kalimat & Percakapan Bebas
        </Text>
        <Text style={[styles.subtitle, { color: palette.inkSoft }]}>
          Tempel kalimat Jepang atau dialog multi-baris. Gemini AI akan memecah Kanji, partikel (は/に/が/を), konjugasi, dan struktur S-O-P lalu menyimpannya ke cache offline.
        </Text>
      </WashiCard>

      {!hasGeminiKey ? (
        <WashiCard style={{ borderColor: palette.shu }}>
          <View style={styles.warnRow}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ color: palette.shu, fontWeight: '700', fontSize: 13 }}>
                Gemini API Key belum dipasang
              </Text>
              <Text style={{ color: palette.inkSoft, fontSize: 12 }}>
                Masukkan API Key Gemini (BYOK) di halaman Pengaturan.
              </Text>
            </View>
            <Link href="/settings" asChild>
              <Pressable style={[styles.warnBtn, { backgroundColor: palette.shu }]}>
                <Text style={{ color: palette.paper, fontSize: 12, fontWeight: '700' }}>
                  Atur
                </Text>
              </Pressable>
            </Link>
          </View>
        </WashiCard>
      ) : null}

      <View style={styles.inputSection}>
        <MicroLabel>Teks Bahasa Jepang</MicroLabel>
        <TextInput
          multiline
          numberOfLines={5}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Contoh: 私は毎日日本語を勉強します。"
          placeholderTextColor={palette.inkFaint}
          style={[
            styles.textArea,
            {
              backgroundColor: palette.paper2,
              borderColor: palette.inkLine,
              color: palette.ink,
              fontFamily: SumiFonts.kyokasho,
            },
          ]}
        />
      </View>

      <View style={styles.samplesSection}>
        <MicroLabel>Contoh Cepat (tap untuk isi)</MicroLabel>
        {SAMPLES.map((sample, idx) => (
          <Pressable
            key={idx}
            onPress={() => setInputText(sample)}
            style={[
              styles.sampleChip,
              { backgroundColor: palette.paper2, borderColor: palette.inkLine },
            ]}>
            <Text style={[styles.sampleText, { color: palette.ink, fontFamily: SumiFonts.kyokasho }]}>
              {sample}
            </Text>
          </Pressable>
        ))}
      </View>

      {errorMsg ? (
        <WashiCard style={{ borderColor: palette.shu }}>
          <Text style={{ color: palette.shu, fontSize: 13, fontWeight: '700' }}>
            {errorMsg}
          </Text>
        </WashiCard>
      ) : null}

      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={palette.shu} />
          <Text style={{ color: palette.inkSoft, fontSize: 13 }}>
            Membedah kalimat dengan Gemini AI...
          </Text>
        </View>
      ) : (
        <SumiButton
          label="✨ Bedah Sekarang"
          tone="shu"
          disabled={!inputText.trim()}
          onPress={handleAnalyze}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 40 },
  title: { fontSize: 20, marginTop: 6 },
  subtitle: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  warnRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  warnBtn: { borderRadius: 2, paddingHorizontal: 12, paddingVertical: 8 },
  inputSection: { gap: 8 },
  textArea: {
    borderWidth: 1,
    borderRadius: 2,
    padding: 14,
    minHeight: 120,
    textAlignVertical: 'top',
    fontSize: 16,
    lineHeight: 24,
  },
  samplesSection: { gap: 8 },
  sampleChip: { borderWidth: 1, borderRadius: 2, padding: 12 },
  sampleText: { fontSize: 14, lineHeight: 20 },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
  },
});
