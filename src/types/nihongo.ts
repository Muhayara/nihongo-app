export type SopRole =
  | 'TOPIC_SUBJECT'
  | 'OBJECT'
  | 'ADVERBIAL_TIME'
  | 'ADVERBIAL_PLACE'
  | 'ADVERBIAL_OTHER'
  | 'PREDICATE'
  | 'CONJUNCTION'
  | 'SENTENCE_FINAL';

export type ScriptType =
  | 'KANJI'
  | 'HIRAGANA'
  | 'KATAKANA'
  | 'MIXED'
  | 'PUNCTUATION';

export type PartOfSpeech =
  | 'NOUN'
  | 'PRONOUN'
  | 'TIME_NOUN'
  | 'PLACE_NOUN'
  | 'PARTICLE'
  | 'VERB'
  | 'I_ADJ'
  | 'NA_ADJ'
  | 'ADVERB'
  | 'COPULA'
  | 'CONJUNCTION'
  | 'EXPRESSION'
  | 'COUNTER'
  | 'PUNCTUATION';

export interface KanjiDetail {
  char: string;
  onyomi: string;
  kunyomi: string;
  meaningId: string;
  jlpt?: string;
}

export interface ConjugationInfo {
  dictionaryForm: string;
  group: string;
  stem: string;
  ending: string;
  negative?: string;
  past?: string;
  pastNegative?: string;
  teForm?: string;
}

export interface SentenceToken {
  id: string;
  surface: string;
  reading: string;
  romaji: string;
  scriptType: ScriptType;
  pos: PartOfSpeech;
  posLabelId: string;
  sopRole: SopRole;
  meaningId: string;
  grammarNoteId: string;
  kanaNoteId?: string;
  conjugation?: ConjugationInfo;
  kanjiDetails?: KanjiDetail[];
}

export interface SentenceClause {
  role: SopRole;
  labelId: string;
  tokenIds: string[];
}

export type SentenceSource = 'curated' | 'ai_gemini';

export interface SentenceBreakdown {
  id: string;
  source: SentenceSource;
  lessonId?: string;
  lessonRef: string;
  conversationId?: string;
  seqOrder?: number;
  speaker?: string | null;
  japanese: string;
  translationId: string;
  literalNote: string;
  clauses: SentenceClause[];
  tokens: SentenceToken[];
  createdAt?: number;
}

export type LessonCategory = 'minna' | 'it_japan' | 'custom';

export interface LessonRecord {
  id: string;
  title: string;
  category: LessonCategory;
  level: string;
  sortOrder: number;
  description: string;
  conversationCount?: number;
  sentenceCount?: number;
}

export interface ConversationRecord {
  id: string;
  lessonId: string;
  title: string;
  situationId: string;
  isCustom: boolean;
  sentenceCount?: number;
}

export interface KanjiN5Item {
  char: string;
  seqNo: number;
  groupName: string;
  onyomi: string;
  kunyomi: string;
  meaningId: string;
  exampleWord: string;
  exampleReading: string;
  masteryStatus: 0 | 1 | 2;
}

export type KanaScript = 'hiragana' | 'katakana';
export type KanaSubtype = 'basic' | 'dakuten' | 'handakuten' | 'yoon' | 'sokuon';

export interface KanaItem {
  char: string;
  romaji: string;
  script: KanaScript;
  subtype: KanaSubtype;
  rowGroup: string;
  mnemonicId: string;
  masteryStatus: 0 | 1 | 2;
}

export type SrsItemType = 'token' | 'kanji' | 'sentence';

export interface SrsCardBack {
  reading: string;
  romaji?: string;
  meaningId: string;
  detailNote?: string;
  exampleJapanese?: string;
}

export interface SrsCardRecord {
  id: string;
  itemType: SrsItemType;
  refKey: string;
  frontText: string;
  back: SrsCardBack;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
}

export type QuizType = 'particle' | 'conjugation' | 'kanji_reading' | 'sop_order';

export interface QuizQuestion {
  id: string;
  sentenceId: string;
  type: QuizType;
  promptId: string;
  japaneseContext: string;
  options: string[];
  correctAnswer: string;
  explanationId: string;
}

export interface UserPreferences {
  showFurigana: boolean;
  showRomaji: boolean;
  showSopColors: boolean;
  ttsRate: 0.75 | 1.0;
}
