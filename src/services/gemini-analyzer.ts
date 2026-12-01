import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { getAiCachedBreakdown, saveAiAnalysisResult } from '@/db/repositories';
import { SentenceBreakdown, SentenceToken, SopRole } from '@/types/nihongo';

const GEMINI_KEY_STORAGE = 'nihongo_gemini_api_key';
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

// Fallback in-memory storage on web where SecureStore is unavailable
let webMemoryKey: string | null = null;

export async function saveGeminiApiKey(apiKey: string): Promise<void> {
  const trimmed = apiKey.trim();
  if (Platform.OS === 'web') {
    webMemoryKey = trimmed || null;
    if (typeof localStorage !== 'undefined') {
      if (trimmed) {
        localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
      } else {
        localStorage.removeItem(GEMINI_KEY_STORAGE);
      }
    }
    return;
  }
  if (!trimmed) {
    await SecureStore.deleteItemAsync(GEMINI_KEY_STORAGE);
    return;
  }
  await SecureStore.setItemAsync(GEMINI_KEY_STORAGE, trimmed);
}

export async function getGeminiApiKey(): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(GEMINI_KEY_STORAGE) ?? webMemoryKey;
    }
    return webMemoryKey;
  }
  return SecureStore.getItemAsync(GEMINI_KEY_STORAGE);
}

export function hashInputText(input: string): string {
  const normalized = input.trim().replace(/\s+/g, ' ');
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a_${(hash >>> 0).toString(16)}_${normalized.length}`;
}

const VALID_SOP_ROLES: SopRole[] = [
  'TOPIC_SUBJECT',
  'OBJECT',
  'ADVERBIAL_TIME',
  'ADVERBIAL_PLACE',
  'ADVERBIAL_OTHER',
  'PREDICATE',
  'CONJUNCTION',
  'SENTENCE_FINAL',
];

function sanitizeSentences(rawList: unknown[], baseId: string): SentenceBreakdown[] {
  return rawList.map((item, idx) => {
    const obj = item as Record<string, unknown>;
    const rawTokens = Array.isArray(obj.tokens) ? obj.tokens : [];
    const tokens: SentenceToken[] = rawTokens.map((t, tIdx) => {
      const tok = t as Record<string, unknown>;
      const sopRole = VALID_SOP_ROLES.includes(tok.sopRole as SopRole)
        ? (tok.sopRole as SopRole)
        : 'ADVERBIAL_OTHER';
      return {
        id: String(tok.id || `t${tIdx + 1}`),
        surface: String(tok.surface || ''),
        reading: String(tok.reading || tok.surface || ''),
        romaji: String(tok.romaji || ''),
        scriptType: (tok.scriptType as SentenceToken['scriptType']) || 'HIRAGANA',
        pos: (tok.pos as SentenceToken['pos']) || 'NOUN',
        posLabelId: String(tok.posLabelId || 'Kata'),
        sopRole,
        meaningId: String(tok.meaningId || ''),
        grammarNoteId: String(tok.grammarNoteId || ''),
        kanaNoteId: tok.kanaNoteId ? String(tok.kanaNoteId) : undefined,
        conjugation: tok.conjugation as SentenceToken['conjugation'],
        kanjiDetails: Array.isArray(tok.kanjiDetails)
          ? (tok.kanjiDetails as SentenceToken['kanjiDetails'])
          : undefined,
      };
    });

    const tokenIdsSet = new Set(tokens.map((t) => t.id));
    const rawClauses = Array.isArray(obj.clauses) ? obj.clauses : [];
    const clauses = rawClauses
      .map((c) => {
        const cl = c as Record<string, unknown>;
        const role = VALID_SOP_ROLES.includes(cl.role as SopRole)
          ? (cl.role as SopRole)
          : 'ADVERBIAL_OTHER';
        const tids = Array.isArray(cl.tokenIds)
          ? cl.tokenIds.map(String).filter((id) => tokenIdsSet.has(id))
          : [];
        return {
          role,
          labelId: String(cl.labelId || role),
          tokenIds: tids,
        };
      })
      .filter((c) => c.tokenIds.length > 0);

    return {
      id: `${baseId}-${idx + 1}`,
      source: 'ai_gemini',
      lessonRef: 'Analisis AI (Gemini)',
      speaker: obj.speaker ? String(obj.speaker) : null,
      japanese: String(obj.japanese || tokens.map((t) => t.surface).join('')),
      translationId: String(obj.translationId || ''),
      literalNote: String(obj.literalNote || ''),
      clauses,
      tokens,
    };
  });
}

const SYSTEM_PROMPT = `Kamu adalah guru bahasa Jepang profesional untuk pelajar Indonesia (level pemula N5 hingga N2).
Tugasmu: membedah input kalimat atau percakapan bahasa Jepang menjadi JSON terstruktur untuk aplikasi belajar.

Aturan wajib:
1. Jika input terdiri dari beberapa baris dialog (mis. "A: ... \\n B: ..."), pecah menjadi beberapa item dalam array "sentences", isi field "speaker" jika ada nama pembicara.
2. Tokenisasi harus utuh: gabungan seluruh "tokens[].surface" harus membentuk ulang kalimat "japanese" secara lengkap tanpa ada karakter yang hilang.
3. Untuk partikel:
   - は sebagai penanda topik -> reading "わ", romaji "wa"
   - へ sebagai penanda arah -> reading "え", romaji "e"
   - を sebagai penanda objek -> reading "を", romaji "o"
4. Untuk setiap kata kerja / kata sifat yang mengalami konjugasi (mis. ます, ません, ました, て, ない, た), isi objek "conjugation" (dictionaryForm, group, stem, ending, negative, past, teForm).
5. Untuk setiap token yang mengandung huruf Kanji, isi array "kanjiDetails" (char, onyomi, kunyomi, meaningId, jlpt).
6. Untuk kata Katakana atau Hiragana lanjutan (っ, きゃ, ゛, ゜, ー), isi "kanaNoteId" dengan tips cara bacanya.
7. Semua penjelasan ("meaningId", "grammarNoteId", "literalNote", "translationId", "posLabelId", "labelId") wajib dalam Bahasa Indonesia yang jelas dan ringkas.
8. Kembalikan HANYA JSON murni sesuai format:
{
  "conversationTitle": "string (jika dialog > 1 kalimat)",
  "sentences": [
    {
      "speaker": "string or null",
      "japanese": "string",
      "translationId": "string",
      "literalNote": "string",
      "clauses": [
        { "role": "TOPIC_SUBJECT|OBJECT|ADVERBIAL_TIME|ADVERBIAL_PLACE|ADVERBIAL_OTHER|PREDICATE|CONJUNCTION|SENTENCE_FINAL", "labelId": "string", "tokenIds": ["t1"] }
      ],
      "tokens": [
        {
          "id": "t1",
          "surface": "string",
          "reading": "string (hiragana)",
          "romaji": "string",
          "scriptType": "KANJI|HIRAGANA|KATAKANA|MIXED|PUNCTUATION",
          "pos": "NOUN|PRONOUN|TIME_NOUN|PLACE_NOUN|PARTICLE|VERB|I_ADJ|NA_ADJ|ADVERB|COPULA|CONJUNCTION|EXPRESSION|COUNTER|PUNCTUATION",
          "posLabelId": "string",
          "sopRole": "TOPIC_SUBJECT|OBJECT|ADVERBIAL_TIME|ADVERBIAL_PLACE|ADVERBIAL_OTHER|PREDICATE|CONJUNCTION|SENTENCE_FINAL",
          "meaningId": "string",
          "grammarNoteId": "string",
          "kanaNoteId": "string (opsional)",
          "conjugation": { "dictionaryForm": "", "group": "", "stem": "", "ending": "", "negative": "", "past": "", "teForm": "" },
          "kanjiDetails": [{ "char": "", "onyomi": "", "kunyomi": "", "meaningId": "", "jlpt": "N5" }]
        }
      ]
    }
  ]
}`;

export async function analyzeJapaneseWithGemini(rawInput: string): Promise<{
  fromCache: boolean;
  conversationId: string | null;
  firstSentenceId: string;
  sentences: SentenceBreakdown[];
}> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Masukkan kalimat atau percakapan Jepang terlebih dahulu.');
  }

  const inputHash = hashInputText(trimmed);
  const cached = await getAiCachedBreakdown(inputHash);
  if (cached && cached.length > 0) {
    return {
      fromCache: true,
      conversationId: cached[0].conversationId ?? null,
      firstSentenceId: cached[0].id,
      sentences: cached,
    };
  }

  const apiKey = await getGeminiApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: `Bedah kalimat/percakapan berikut:\n${trimmed}` }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error('API Key Gemini tidak valid atau belum aktif. Cek lagi di Pengaturan.');
    }
    throw new Error(`Gemini API gagal (${response.status}): ${errBody.slice(0, 140)}`);
  }

  const json = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Respons dari Gemini kosong. Coba lagi.');
  }

  const parsed = JSON.parse(rawText) as {
    conversationTitle?: string;
    sentences?: unknown[];
  };

  if (!Array.isArray(parsed.sentences) || parsed.sentences.length === 0) {
    throw new Error('Format analisis tidak lengkap. Coba kalimat yang lebih jelas.');
  }

  const baseId = `ai-${Date.now()}`;
  const sentences = sanitizeSentences(parsed.sentences, baseId);
  const saved = await saveAiAnalysisResult(
    inputHash,
    trimmed,
    sentences,
    parsed.conversationTitle
  );

  return {
    fromCache: false,
    conversationId: saved.conversationId,
    firstSentenceId: saved.firstSentenceId,
    sentences,
  };
}
