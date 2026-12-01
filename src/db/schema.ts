export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  level TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  lesson_id TEXT NOT NULL REFERENCES lessons(id),
  title TEXT NOT NULL,
  situation_id TEXT NOT NULL,
  is_custom INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sentences (
  id TEXT PRIMARY KEY,
  lesson_id TEXT REFERENCES lessons(id),
  conversation_id TEXT REFERENCES conversations(id),
  seq_order INTEGER DEFAULT 0,
  speaker TEXT,
  japanese TEXT NOT NULL,
  translation_id TEXT NOT NULL,
  breakdown_json TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_cache (
  input_hash TEXT PRIMARY KEY,
  raw_input TEXT NOT NULL,
  result_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS kanji_n5 (
  char TEXT PRIMARY KEY,
  seq_no INTEGER NOT NULL,
  group_name TEXT NOT NULL,
  onyomi TEXT,
  kunyomi TEXT,
  meaning_id TEXT NOT NULL,
  example_word TEXT,
  example_reading TEXT,
  mastery_status INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS kana_items (
  char TEXT PRIMARY KEY,
  romaji TEXT NOT NULL,
  script TEXT NOT NULL,
  subtype TEXT NOT NULL,
  row_group TEXT NOT NULL,
  mnemonic_id TEXT,
  mastery_status INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS srs_cards (
  id TEXT PRIMARY KEY,
  item_type TEXT NOT NULL,
  ref_key TEXT NOT NULL,
  front_text TEXT NOT NULL,
  back_json TEXT NOT NULL,
  ease_factor REAL DEFAULT 2.5,
  interval_days INTEGER DEFAULT 0,
  repetitions INTEGER DEFAULT 0,
  due_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sentence_id TEXT NOT NULL REFERENCES sentences(id),
  quiz_type TEXT NOT NULL,
  is_correct INTEGER NOT NULL,
  attempted_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sumi_kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

export const SEED_VERSION = '1';
