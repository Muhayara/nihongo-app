import * as SQLite from 'expo-sqlite';

import kanaSeed from '@/data/kana.json';
import kanjiSeed from '@/data/kanji_n5.json';
import lessonsSeed from '@/data/lessons_seed.json';
import { SCHEMA_SQL, SEED_VERSION } from '@/db/schema';
import {
  KanaItem,
  KanjiN5Item,
  LessonCategory,
  SentenceBreakdown,
} from '@/types/nihongo';

const DB_NAME = 'nihongo_study.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

interface SeedLesson {
  id: string;
  title: string;
  category: LessonCategory;
  level: string;
  sortOrder: number;
  description: string;
}

interface SeedConversation {
  id: string;
  lessonId: string;
  title: string;
  situationId: string;
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }
  if (!initPromise) {
    initPromise = initializeDatabase();
  }
  return initPromise;
}

async function initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync(SCHEMA_SQL);
  await seedIfNeeded(db);
  dbInstance = db;
  return db;
}

async function seedIfNeeded(db: SQLite.SQLiteDatabase): Promise<void> {
  const existingVersion = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'seed_version'`
  );

  if (existingVersion?.value === SEED_VERSION) {
    return;
  }

  const now = Date.now();
  const typedLessons = lessonsSeed.lessons as SeedLesson[];
  const typedConversations = lessonsSeed.conversations as SeedConversation[];
  const typedSentences = lessonsSeed.sentences as SentenceBreakdown[];
  const typedKanji = kanjiSeed as KanjiN5Item[];
  const typedKana = kanaSeed as KanaItem[];

  await db.withTransactionAsync(async () => {
    for (const lesson of typedLessons) {
      await db.runAsync(
        `INSERT OR REPLACE INTO lessons (id, title, category, level, sort_order, description)
         VALUES (?, ?, ?, ?, ?, ?)`,
        lesson.id,
        lesson.title,
        lesson.category,
        lesson.level,
        lesson.sortOrder,
        lesson.description
      );
    }

    for (const conv of typedConversations) {
      await db.runAsync(
        `INSERT OR REPLACE INTO conversations (id, lesson_id, title, situation_id, is_custom)
         VALUES (?, ?, ?, ?, 0)`,
        conv.id,
        conv.lessonId,
        conv.title,
        conv.situationId
      );
    }

    for (const sent of typedSentences) {
      await db.runAsync(
        `INSERT OR REPLACE INTO sentences
         (id, lesson_id, conversation_id, seq_order, speaker, japanese, translation_id, breakdown_json, source, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        sent.id,
        sent.lessonId ?? null,
        sent.conversationId ?? null,
        sent.seqOrder ?? 0,
        sent.speaker ?? null,
        sent.japanese,
        sent.translationId,
        JSON.stringify(sent),
        sent.source,
        now
      );
    }

    for (const kanji of typedKanji) {
      await db.runAsync(
        `INSERT OR IGNORE INTO kanji_n5
         (char, seq_no, group_name, onyomi, kunyomi, meaning_id, example_word, example_reading, mastery_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        kanji.char,
        kanji.seqNo,
        kanji.groupName,
        kanji.onyomi,
        kanji.kunyomi,
        kanji.meaningId,
        kanji.exampleWord,
        kanji.exampleReading,
        kanji.masteryStatus
      );
    }

    for (const kana of typedKana) {
      await db.runAsync(
        `INSERT OR IGNORE INTO kana_items
         (char, romaji, script, subtype, row_group, mnemonic_id, mastery_status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        kana.char,
        kana.romaji,
        kana.script,
        kana.subtype,
        kana.rowGroup,
        kana.mnemonicId,
        kana.masteryStatus
      );
    }

    const defaultPrefs: [string, string][] = [
      ['show_furigana', 'true'],
      ['show_romaji', 'false'],
      ['show_sop_colors', 'true'],
      ['tts_rate', '1.0'],
      ['seed_version', SEED_VERSION],
    ];

    for (const [k, v] of defaultPrefs) {
      await db.runAsync(
        `INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)`,
        k,
        v
      );
    }
  });
}
