import { SOP_ROLE_CONFIG } from '@/constants/sop-colors';
import { QuizQuestion, SentenceBreakdown, SopRole } from '@/types/nihongo';

const COMMON_PARTICLES = ['は', 'が', 'を', 'に', 'へ', 'で', 'と', 'の', 'から', 'まで', 'も', 'か'];

function pickDistractors(correct: string, pool: string[], count = 3): string[] {
  const unique = Array.from(new Set(pool.filter((p) => p && p !== correct)));
  const shuffled = [...unique].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function shuffleOptions(correct: string, distractors: string[]): string[] {
  return [correct, ...distractors].sort(() => Math.random() - 0.5);
}

export function generateContextualQuizzes(sentence: SentenceBreakdown): QuizQuestion[] {
  const questions: QuizQuestion[] = [];

  // 1. Particle fill-in-the-blank
  const particleToken = sentence.tokens.find(
    (t) => t.pos === 'PARTICLE' && COMMON_PARTICLES.includes(t.surface)
  );
  if (particleToken) {
    const blanked = sentence.tokens
      .map((t) => (t.id === particleToken.id ? '【 ？ 】' : t.surface))
      .join('');
    const distractors = pickDistractors(particleToken.surface, COMMON_PARTICLES, 3);
    questions.push({
      id: `${sentence.id}-q-particle`,
      sentenceId: sentence.id,
      type: 'particle',
      promptId: 'Partikel apa yang tepat untuk melengkapi kalimat ini?',
      japaneseContext: `${blanked}\n"${sentence.translationId}"`,
      options: shuffleOptions(particleToken.surface, distractors),
      correctAnswer: particleToken.surface,
      explanationId: particleToken.grammarNoteId,
    });
  }

  // 2. Kanji reading quiz
  const kanjiToken = sentence.tokens.find(
    (t) =>
      (t.scriptType === 'KANJI' || t.scriptType === 'MIXED') &&
      t.kanjiDetails &&
      t.kanjiDetails.length > 0 &&
      t.reading !== t.surface
  );
  if (kanjiToken) {
    const otherReadings = sentence.tokens
      .filter((t) => t.id !== kanjiToken.id && t.reading && t.pos !== 'PUNCTUATION')
      .map((t) => t.reading);
    const fallbackReadings = ['たべます', 'いきます', 'にほんご', 'じかん', 'せんせい', 'わたし', 'きょう', 'がくせい'];
    const distractors = pickDistractors(
      kanjiToken.reading,
      [...otherReadings, ...fallbackReadings],
      3
    );
    questions.push({
      id: `${sentence.id}-q-kanji`,
      sentenceId: sentence.id,
      type: 'kanji_reading',
      promptId: `Bagaimana cara baca dari "${kanjiToken.surface}" (${kanjiToken.meaningId})?`,
      japaneseContext: sentence.japanese,
      options: shuffleOptions(kanjiToken.reading, distractors),
      correctAnswer: kanjiToken.reading,
      explanationId: `${kanjiToken.surface} dibaca "${kanjiToken.reading}" (${kanjiToken.romaji}).`,
    });
  }

  // 3. Verb / Adjective conjugation or meaning quiz
  const predToken = sentence.tokens.find(
    (t) => (t.pos === 'VERB' || t.pos === 'I_ADJ' || t.pos === 'NA_ADJ') && t.conjugation
  );
  if (predToken && predToken.conjugation) {
    const conj = predToken.conjugation;
    const altPool = [
      conj.negative,
      conj.past,
      conj.teForm,
      conj.dictionaryForm.split(' ')[0],
      '食べません',
      '行きました',
      'わかります',
      'ありません',
    ].filter((x): x is string => Boolean(x));
    const distractors = pickDistractors(predToken.surface, altPool, 3);
    if (distractors.length >= 2) {
      questions.push({
        id: `${sentence.id}-q-conj`,
        sentenceId: sentence.id,
        type: 'conjugation',
        promptId: `Bentuk kata "${conj.dictionaryForm}" yang tepat di kalimat "${sentence.translationId}" adalah:`,
        japaneseContext: sentence.tokens
          .map((t) => (t.id === predToken.id ? '【 ＿＿＿ 】' : t.surface))
          .join(''),
        options: shuffleOptions(predToken.surface, distractors),
        correctAnswer: predToken.surface,
        explanationId: `Akar "${conj.stem}" + akhiran "${conj.ending}". ${predToken.grammarNoteId}`,
      });
    }
  }

  // 4. S-O-P role identification quiz
  const meaningfulClauses = sentence.clauses.filter(
    (c) =>
      c.role !== 'SENTENCE_FINAL' &&
      c.role !== 'CONJUNCTION' &&
      c.tokenIds.length > 0
  );
  if (meaningfulClauses.length >= 2) {
    const targetClause = meaningfulClauses[0];
    const clauseSurface = targetClause.tokenIds
      .map((tid) => sentence.tokens.find((t) => t.id === tid)?.surface ?? '')
      .join('');
    const correctLabel = SOP_ROLE_CONFIG[targetClause.role]?.labelId ?? targetClause.labelId;
    const allRoleLabels = (Object.keys(SOP_ROLE_CONFIG) as SopRole[])
      .filter((r) => r !== 'CONJUNCTION' && r !== 'SENTENCE_FINAL')
      .map((r) => SOP_ROLE_CONFIG[r].labelId);
    const distractors = pickDistractors(correctLabel, allRoleLabels, 3);
    questions.push({
      id: `${sentence.id}-q-sop`,
      sentenceId: sentence.id,
      type: 'sop_order',
      promptId: `Apa peran bagian 「${clauseSurface}」 dalam struktur kalimat ini?`,
      japaneseContext: `${sentence.japanese}\n"${sentence.translationId}"`,
      options: shuffleOptions(correctLabel, distractors),
      correctAnswer: correctLabel,
      explanationId: sentence.literalNote,
    });
  }

  return questions;
}
