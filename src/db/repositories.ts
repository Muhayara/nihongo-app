import { getDatabase } from '@/db/database';
import { computeNextSrsState } from '@/services/srs-scheduler';
import { CardRec, DayStat, StreakState } from '@/srs/fsrs-engine';
import { PaperThemeMode } from '@/constants/sumi-theme';
import { Lang } from '@/lib/sumi-i18n';
import { Level } from '@/types/sumi';
import {
  ConversationRecord,
  KanaItem,
  KanaScript,
  KanjiN5Item,
  LessonRecord,
  QuizType,
  SentenceBreakdown,
  SrsCardBack,
  SrsCardRecord,
  SrsItemType,
  UserPreferences,
} from '@/types/nihongo';

export interface SumiSettings {
  dailyNew: number;
  levels: Level[];
  reviewMode: 'typed' | 'flash';
  autoAudio: boolean;
  batch: number;
}

export interface SumiPersistedData {
  cards: Record<string, CardRec>;
  days: Record<string, DayStat>;
  streak: StreakState;
  writing: Record<string, number>;
  sumiSettings: SumiSettings;
  lang: Lang;
  paperTheme: PaperThemeMode;
}

const DEFAULT_SUMI_DATA: SumiPersistedData = {
  cards: {},
  days: {},
  streak: { current: 0, best: 0, last: null },
  writing: {},
  sumiSettings: {
    dailyNew: 10,
    levels: [5, 4, 3, 2],
    reviewMode: 'typed',
    autoAudio: true,
    batch: 5,
  },
  lang: 'id',
  paperTheme: 'washi',
};

export async function loadSumiPersistedData(): Promise<SumiPersistedData> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM sumi_kv WHERE key = 'sumi_state_v1'`
  );
  if (!row) return DEFAULT_SUMI_DATA;
  try {
    const parsed = JSON.parse(row.value) as Partial<SumiPersistedData>;
    return {
      cards: parsed.cards ?? {},
      days: parsed.days ?? {},
      streak: parsed.streak ?? DEFAULT_SUMI_DATA.streak,
      writing: parsed.writing ?? {},
      sumiSettings: {
        ...DEFAULT_SUMI_DATA.sumiSettings,
        ...(parsed.sumiSettings ?? {}),
      },
      lang: parsed.lang === 'en' ? 'en' : 'id',
      paperTheme:
        parsed.paperTheme === 'yoru' || parsed.paperTheme === 'auto'
          ? parsed.paperTheme
          : 'washi',
    };
  } catch {
    return DEFAULT_SUMI_DATA;
  }
}

export async function saveSumiPersistedData(data: SumiPersistedData): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO sumi_kv (key, value) VALUES ('sumi_state_v1', ?)`,
    JSON.stringify(data)
  );
}

function parseSentenceRow(row: {
  id: string;
  lesson_id: string | null;
  conversation_id: string | null;
  seq_order: number;
  speaker: string | null;
  japanese: string;
  translation_id: string;
  breakdown_json: string;
  source: 'curated' | 'ai_gemini';
  created_at: number;
}): SentenceBreakdown {
  const parsed = JSON.parse(row.breakdown_json) as SentenceBreakdown;
  return {
    ...parsed,
    id: row.id,
    lessonId: row.lesson_id ?? parsed.lessonId,
    conversationId: row.conversation_id ?? parsed.conversationId,
    seqOrder: row.seq_order,
    speaker: row.speaker,
    japanese: row.japanese,
    translationId: row.translation_id,
    source: row.source,
    createdAt: row.created_at,
  };
}

export async function getPreferences(): Promise<UserPreferences> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    `SELECT key, value FROM app_settings WHERE key IN ('show_furigana', 'show_romaji', 'show_sop_colors', 'tts_rate')`
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    showFurigana: map.get('show_furigana') !== 'false',
    showRomaji: map.get('show_romaji') === 'true',
    showSopColors: map.get('show_sop_colors') !== 'false',
    ttsRate: map.get('tts_rate') === '0.75' ? 0.75 : 1.0,
  };
}

export async function savePreference(
  key: 'show_furigana' | 'show_romaji' | 'show_sop_colors' | 'tts_rate',
  value: string
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)`,
    key,
    value
  );
}

export async function getLessonsWithStats(): Promise<LessonRecord[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    title: string;
    category: 'minna' | 'it_japan' | 'custom';
    level: string;
    sort_order: number;
    description: string;
    conversation_count: number;
    sentence_count: number;
  }>(`
    SELECT
      l.id,
      l.title,
      l.category,
      l.level,
      l.sort_order,
      l.description,
      (SELECT COUNT(*) FROM conversations c WHERE c.lesson_id = l.id) AS conversation_count,
      (SELECT COUNT(*) FROM sentences s WHERE s.lesson_id = l.id) AS sentence_count
    FROM lessons l
    ORDER BY l.sort_order ASC
  `);

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    level: r.level,
    sortOrder: r.sort_order,
    description: r.description ?? '',
    conversationCount: r.conversation_count,
    sentenceCount: r.sentence_count,
  }));
}

export async function getLessonDetail(lessonId: string): Promise<{
  lesson: LessonRecord | null;
  conversations: ConversationRecord[];
  sentences: SentenceBreakdown[];
}> {
  const db = await getDatabase();
  const lessonRow = await db.getFirstAsync<{
    id: string;
    title: string;
    category: 'minna' | 'it_japan' | 'custom';
    level: string;
    sort_order: number;
    description: string;
  }>(`SELECT * FROM lessons WHERE id = ?`, lessonId);

  if (!lessonRow) {
    return { lesson: null, conversations: [], sentences: [] };
  }

  const convRows = await db.getAllAsync<{
    id: string;
    lesson_id: string;
    title: string;
    situation_id: string;
    is_custom: number;
    sentence_count: number;
  }>(
    `SELECT c.*, (SELECT COUNT(*) FROM sentences s WHERE s.conversation_id = c.id) AS sentence_count
     FROM conversations c WHERE c.lesson_id = ?`,
    lessonId
  );

  const sentRows = await db.getAllAsync<{
    id: string;
    lesson_id: string | null;
    conversation_id: string | null;
    seq_order: number;
    speaker: string | null;
    japanese: string;
    translation_id: string;
    breakdown_json: string;
    source: 'curated' | 'ai_gemini';
    created_at: number;
  }>(
    `SELECT * FROM sentences WHERE lesson_id = ? ORDER BY seq_order ASC, created_at ASC`,
    lessonId
  );

  return {
    lesson: {
      id: lessonRow.id,
      title: lessonRow.title,
      category: lessonRow.category,
      level: lessonRow.level,
      sortOrder: lessonRow.sort_order,
      description: lessonRow.description ?? '',
    },
    conversations: convRows.map((c) => ({
      id: c.id,
      lessonId: c.lesson_id,
      title: c.title,
      situationId: c.situation_id,
      isCustom: c.is_custom === 1,
      sentenceCount: c.sentence_count,
    })),
    sentences: sentRows.map(parseSentenceRow),
  };
}

export async function getConversationWithSentences(conversationId: string): Promise<{
  conversation: ConversationRecord | null;
  sentences: SentenceBreakdown[];
}> {
  const db = await getDatabase();
  const conv = await db.getFirstAsync<{
    id: string;
    lesson_id: string;
    title: string;
    situation_id: string;
    is_custom: number;
  }>(`SELECT * FROM conversations WHERE id = ?`, conversationId);

  if (!conv) {
    return { conversation: null, sentences: [] };
  }

  const sentRows = await db.getAllAsync<{
    id: string;
    lesson_id: string | null;
    conversation_id: string | null;
    seq_order: number;
    speaker: string | null;
    japanese: string;
    translation_id: string;
    breakdown_json: string;
    source: 'curated' | 'ai_gemini';
    created_at: number;
  }>(
    `SELECT * FROM sentences WHERE conversation_id = ? ORDER BY seq_order ASC, created_at ASC`,
    conversationId
  );

  return {
    conversation: {
      id: conv.id,
      lessonId: conv.lesson_id,
      title: conv.title,
      situationId: conv.situation_id,
      isCustom: conv.is_custom === 1,
    },
    sentences: sentRows.map(parseSentenceRow),
  };
}

export async function getSentenceWithNeighbors(sentenceId: string): Promise<{
  sentence: SentenceBreakdown | null;
  prevId: string | null;
  nextId: string | null;
}> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    id: string;
    lesson_id: string | null;
    conversation_id: string | null;
    seq_order: number;
    speaker: string | null;
    japanese: string;
    translation_id: string;
    breakdown_json: string;
    source: 'curated' | 'ai_gemini';
    created_at: number;
  }>(`SELECT * FROM sentences WHERE id = ?`, sentenceId);

  if (!row) {
    return { sentence: null, prevId: null, nextId: null };
  }

  const sentence = parseSentenceRow(row);
  let siblingIds: { id: string }[] = [];
  if (row.conversation_id) {
    siblingIds = await db.getAllAsync<{ id: string }>(
      `SELECT id FROM sentences WHERE conversation_id = ? ORDER BY seq_order ASC, created_at ASC`,
      row.conversation_id
    );
  } else if (row.lesson_id) {
    siblingIds = await db.getAllAsync<{ id: string }>(
      `SELECT id FROM sentences WHERE lesson_id = ? ORDER BY seq_order ASC, created_at ASC`,
      row.lesson_id
    );
  }

  const idx = siblingIds.findIndex((s) => s.id === sentenceId);
  return {
    sentence,
    prevId: idx > 0 ? siblingIds[idx - 1].id : null,
    nextId: idx >= 0 && idx < siblingIds.length - 1 ? siblingIds[idx + 1].id : null,
  };
}

export async function getAiCachedBreakdown(inputHash: string): Promise<SentenceBreakdown[] | null> {
  const db = await getDatabase();
  const cached = await db.getFirstAsync<{ result_json: string }>(
    `SELECT result_json FROM ai_cache WHERE input_hash = ?`,
    inputHash
  );
  if (!cached) {
    return null;
  }
  return JSON.parse(cached.result_json) as SentenceBreakdown[];
}

export async function saveAiAnalysisResult(
  inputHash: string,
  rawInput: string,
  sentences: SentenceBreakdown[],
  conversationTitle?: string
): Promise<{ conversationId: string | null; firstSentenceId: string }> {
  const db = await getDatabase();
  const now = Date.now();
  let conversationId: string | null = null;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT OR IGNORE INTO lessons (id, title, category, level, sort_order, description)
       VALUES ('custom-ai', 'Analisis AI Pribadi', 'custom', 'Custom', 99, 'Kalimat & percakapan yang dibedah lewat Gemini AI.')`
    );

    if (sentences.length > 1) {
      conversationId = `conv-ai-${now}`;
      await db.runAsync(
        `INSERT INTO conversations (id, lesson_id, title, situation_id, is_custom)
         VALUES (?, 'custom-ai', ?, ?, 1)`,
        conversationId,
        conversationTitle || 'Percakapan Custom AI',
        rawInput.slice(0, 120)
      );
    }

    for (let i = 0; i < sentences.length; i++) {
      const s = sentences[i];
      const enriched: SentenceBreakdown = {
        ...s,
        lessonId: 'custom-ai',
        conversationId: conversationId ?? undefined,
        seqOrder: i + 1,
        source: 'ai_gemini',
        createdAt: now,
      };
      await db.runAsync(
        `INSERT OR REPLACE INTO sentences
         (id, lesson_id, conversation_id, seq_order, speaker, japanese, translation_id, breakdown_json, source, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ai_gemini', ?)`,
        enriched.id,
        'custom-ai',
        conversationId,
        i + 1,
        enriched.speaker ?? null,
        enriched.japanese,
        enriched.translationId,
        JSON.stringify(enriched),
        now
      );
    }

    await db.runAsync(
      `INSERT OR REPLACE INTO ai_cache (input_hash, raw_input, result_json, created_at)
       VALUES (?, ?, ?, ?)`,
      inputHash,
      rawInput,
      JSON.stringify(sentences),
      now
    );
  });

  return {
    conversationId,
    firstSentenceId: sentences[0].id,
  };
}

export async function getRecentSentences(limit = 6): Promise<SentenceBreakdown[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    lesson_id: string | null;
    conversation_id: string | null;
    seq_order: number;
    speaker: string | null;
    japanese: string;
    translation_id: string;
    breakdown_json: string;
    source: 'curated' | 'ai_gemini';
    created_at: number;
  }>(`SELECT * FROM sentences ORDER BY created_at DESC, seq_order ASC LIMIT ?`, limit);
  return rows.map(parseSentenceRow);
}

export async function getKanjiN5List(): Promise<KanjiN5Item[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    char: string;
    seq_no: number;
    group_name: string;
    onyomi: string;
    kunyomi: string;
    meaning_id: string;
    example_word: string;
    example_reading: string;
    mastery_status: 0 | 1 | 2;
  }>(`SELECT * FROM kanji_n5 ORDER BY seq_no ASC`);

  return rows.map((r) => ({
    char: r.char,
    seqNo: r.seq_no,
    groupName: r.group_name,
    onyomi: r.onyomi ?? '—',
    kunyomi: r.kunyomi ?? '—',
    meaningId: r.meaning_id,
    exampleWord: r.example_word ?? '',
    exampleReading: r.example_reading ?? '',
    masteryStatus: r.mastery_status,
  }));
}

export async function updateKanjiMastery(char: string, status: 0 | 1 | 2): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`UPDATE kanji_n5 SET mastery_status = ? WHERE char = ?`, status, char);
}

export async function getSentencesContainingText(query: string): Promise<SentenceBreakdown[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    lesson_id: string | null;
    conversation_id: string | null;
    seq_order: number;
    speaker: string | null;
    japanese: string;
    translation_id: string;
    breakdown_json: string;
    source: 'curated' | 'ai_gemini';
    created_at: number;
  }>(`SELECT * FROM sentences WHERE japanese LIKE ? LIMIT 10`, `%${query}%`);
  return rows.map(parseSentenceRow);
}

export async function getKanaList(script?: KanaScript): Promise<KanaItem[]> {
  const db = await getDatabase();
  const rows = script
    ? await db.getAllAsync<{
        char: string;
        romaji: string;
        script: KanaScript;
        subtype: KanaItem['subtype'];
        row_group: string;
        mnemonic_id: string;
        mastery_status: 0 | 1 | 2;
      }>(`SELECT * FROM kana_items WHERE script = ? ORDER BY rowid ASC`, script)
    : await db.getAllAsync<{
        char: string;
        romaji: string;
        script: KanaScript;
        subtype: KanaItem['subtype'];
        row_group: string;
        mnemonic_id: string;
        mastery_status: 0 | 1 | 2;
      }>(`SELECT * FROM kana_items ORDER BY rowid ASC`);

  return rows.map((r) => ({
    char: r.char,
    romaji: r.romaji,
    script: r.script,
    subtype: r.subtype,
    rowGroup: r.row_group,
    mnemonicId: r.mnemonic_id ?? '',
    masteryStatus: r.mastery_status,
  }));
}

export async function updateKanaMastery(char: string, status: 0 | 1 | 2): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`UPDATE kana_items SET mastery_status = ? WHERE char = ?`, status, char);
}

export async function upsertSrsCard(
  itemType: SrsItemType,
  refKey: string,
  frontText: string,
  back: SrsCardBack
): Promise<boolean> {
  const db = await getDatabase();
  const id = `${itemType}:${refKey}`;
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM srs_cards WHERE id = ?`,
    id
  );
  if (existing) {
    return false;
  }
  await db.runAsync(
    `INSERT INTO srs_cards (id, item_type, ref_key, front_text, back_json, ease_factor, interval_days, repetitions, due_at)
     VALUES (?, ?, ?, ?, ?, 2.5, 0, 0, ?)`,
    id,
    itemType,
    refKey,
    frontText,
    JSON.stringify(back),
    Date.now()
  );
  return true;
}

export async function getSrsCards(dueOnly: boolean): Promise<SrsCardRecord[]> {
  const db = await getDatabase();
  const now = Date.now();
  const rows = dueOnly
    ? await db.getAllAsync<{
        id: string;
        item_type: SrsItemType;
        ref_key: string;
        front_text: string;
        back_json: string;
        ease_factor: number;
        interval_days: number;
        repetitions: number;
        due_at: number;
      }>(`SELECT * FROM srs_cards WHERE due_at <= ? ORDER BY due_at ASC`, now)
    : await db.getAllAsync<{
        id: string;
        item_type: SrsItemType;
        ref_key: string;
        front_text: string;
        back_json: string;
        ease_factor: number;
        interval_days: number;
        repetitions: number;
        due_at: number;
      }>(`SELECT * FROM srs_cards ORDER BY due_at ASC`);

  return rows.map((r) => ({
    id: r.id,
    itemType: r.item_type,
    refKey: r.ref_key,
    frontText: r.front_text,
    back: JSON.parse(r.back_json) as SrsCardBack,
    easeFactor: r.ease_factor,
    intervalDays: r.interval_days,
    repetitions: r.repetitions,
    dueAt: r.due_at,
  }));
}

export async function reviewSrsCard(
  card: SrsCardRecord,
  quality: 'again' | 'hard' | 'good' | 'easy'
): Promise<void> {
  const db = await getDatabase();
  const next = computeNextSrsState(card, quality);
  await db.runAsync(
    `UPDATE srs_cards
     SET ease_factor = ?, interval_days = ?, repetitions = ?, due_at = ?
     WHERE id = ?`,
    next.easeFactor,
    next.intervalDays,
    next.repetitions,
    next.dueAt,
    card.id
  );
}

export async function deleteSrsCard(cardId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM srs_cards WHERE id = ?`, cardId);
}

export async function recordQuizAttempt(
  sentenceId: string,
  quizType: QuizType,
  isCorrect: boolean
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO quiz_attempts (sentence_id, quiz_type, is_correct, attempted_at) VALUES (?, ?, ?, ?)`,
    sentenceId,
    quizType,
    isCorrect ? 1 : 0,
    Date.now()
  );
}

export async function getDashboardStats(): Promise<{
  totalSentences: number;
  aiSentences: number;
  masteredKanji: number;
  totalKanji: number;
  masteredKana: number;
  totalKana: number;
  dueSrsCount: number;
  totalSrsCount: number;
  quizCorrect: number;
  quizTotal: number;
}> {
  const db = await getDatabase();
  const now = Date.now();

  const [sentAgg, kanjiAgg, kanaAgg, srsAgg, quizAgg] = await Promise.all([
    db.getFirstAsync<{ total: number; ai_count: number }>(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN source = 'ai_gemini' THEN 1 ELSE 0 END) AS ai_count FROM sentences`
    ),
    db.getFirstAsync<{ total: number; mastered: number }>(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN mastery_status = 2 THEN 1 ELSE 0 END) AS mastered FROM kanji_n5`
    ),
    db.getFirstAsync<{ total: number; mastered: number }>(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN mastery_status = 2 THEN 1 ELSE 0 END) AS mastered FROM kana_items`
    ),
    db.getFirstAsync<{ total: number; due_count: number }>(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN due_at <= ? THEN 1 ELSE 0 END) AS due_count FROM srs_cards`,
      now
    ),
    db.getFirstAsync<{ total: number; correct: number }>(
      `SELECT COUNT(*) AS total, SUM(is_correct) AS correct FROM quiz_attempts`
    ),
  ]);

  return {
    totalSentences: sentAgg?.total ?? 0,
    aiSentences: sentAgg?.ai_count ?? 0,
    masteredKanji: kanjiAgg?.mastered ?? 0,
    totalKanji: kanjiAgg?.total ?? 103,
    masteredKana: kanaAgg?.mastered ?? 0,
    totalKana: kanaAgg?.total ?? 0,
    dueSrsCount: srsAgg?.due_count ?? 0,
    totalSrsCount: srsAgg?.total ?? 0,
    quizCorrect: quizAgg?.correct ?? 0,
    quizTotal: quizAgg?.total ?? 0,
  };
}
