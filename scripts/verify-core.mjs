import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, '.expo/verify-core');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const tempTsconfig = path.join(outDir, 'tsconfig.json');
fs.writeFileSync(
  tempTsconfig,
  JSON.stringify({
    compilerOptions: {
      outDir,
      rootDir: path.join(rootDir, 'src'),
      module: 'commonjs',
      moduleResolution: 'node',
      target: 'es2022',
      esModuleInterop: true,
      resolveJsonModule: true,
      skipLibCheck: true,
      ignoreDeprecations: '6.0',
      paths: { '@/*': [path.join(rootDir, 'src/*')] },
    },
    include: [
      path.join(rootDir, 'src/services/srs-scheduler.ts'),
      path.join(rootDir, 'src/services/quiz-generator.ts'),
      path.join(rootDir, 'src/constants/sop-colors.ts'),
      path.join(rootDir, 'src/types/nihongo.ts'),
      path.join(rootDir, 'src/types/sumi.ts'),
      path.join(rootDir, 'src/srs/fsrs-engine.ts'),
      path.join(rootDir, 'src/lib/answer.ts'),
      path.join(rootDir, 'src/lib/stroke-math.ts'),
      path.join(rootDir, 'src/data/kana-sumi.ts'),
    ],
  }),
  'utf8'
);

execSync(`npx tsc -p "${tempTsconfig}"`, { cwd: rootDir, stdio: 'inherit' });

const quizJsPath = path.join(outDir, 'services/quiz-generator.js');
fs.writeFileSync(
  quizJsPath,
  fs
    .readFileSync(quizJsPath, 'utf8')
    .replace('"@/constants/sop-colors"', '"../constants/sop-colors.js"'),
  'utf8'
);

const { computeNextSrsState } = await import(
  path.join(outDir, 'services/srs-scheduler.js')
);
const { generateContextualQuizzes } = await import(quizJsPath);
const { learnCard, gradeCard, stageOf, Rating } = await import(
  path.join(outDir, 'srs/fsrs-engine.js')
);
const { checkMeaning, checkReading, meaningVariants } = await import(
  path.join(outDir, 'lib/answer.js')
);
const { sampleSvgPath, judgeStroke } = await import(
  path.join(outDir, 'lib/stroke-math.js')
);
const { romajiOf } = await import(path.join(outDir, 'data/kana-sumi.js'));

// 1. Verify SUMI & Sentence datasets
const sumiKanji = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/sumi/kanji.json'), 'utf8')
);
assert.equal(sumiKanji.length, 979, 'Expected 979 SUMI kanji');

const sumiVocab = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/sumi/vocab.json'), 'utf8')
);
assert.ok(sumiVocab.length > 4500, 'Expected ~5000 SUMI vocab');

const strokesBundle = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/sumi/strokes_bundle.json'), 'utf8')
);
assert.equal(Object.keys(strokesBundle).length, 1071, 'Expected 1071 KanjiVG stroke entries');

const lessonsSeed = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/lessons_seed.json'), 'utf8')
);
assert.equal(lessonsSeed.lessons.length, 11);
assert.equal(lessonsSeed.sentences.length, 40);
for (const s of lessonsSeed.sentences) {
  assert.equal(s.tokens.map((t) => t.surface).join(''), s.japanese);
}

// 2. Verify FSRS & Bookmark SRS
const card = learnCard(new Date(1_700_000_000_000));
assert.equal(stageOf(card), 'seed');
const graded = gradeCard(card, Rating.Easy, new Date(1_700_000_060_000));
assert.ok(graded.due > card.due);

const bmAgain = computeNextSrsState({ easeFactor: 2.5, intervalDays: 0, repetitions: 0 }, 'again', 1_700_000_000_000);
assert.equal(bmAgain.intervalDays, 0);

// 3. Verify Answer judging & Kana romaji
assert.equal(checkMeaning('wter', meaningVariants(['water'])), 'close');
assert.equal(checkMeaning('water', meaningVariants(['water'])), 'exact');
assert.equal(checkReading('mizu', ['みず']), 'exact');
assert.equal(romajiOf('きゃ'), 'kya');

// 4. Verify SVG path sampling & Stroke judging
const waterStroke = strokesBundle['06c34'].s[0];
const sampled = sampleSvgPath(waterStroke);
assert.equal(sampled.points.length, 32);
assert.equal(judgeStroke(sampled.points, sampled), 'ok');
assert.equal(judgeStroke([...sampled.points].reverse(), sampled), 'direction');

// 5. Verify Quiz generator
let totalQuestions = 0;
for (const s of lessonsSeed.sentences) {
  const quizzes = generateContextualQuizzes(s);
  totalQuestions += quizzes.length;
  for (const q of quizzes) {
    assert.ok(q.options.includes(q.correctAnswer));
  }
}

fs.rmSync(outDir, { recursive: true, force: true });
console.log(
  `ALL CHECKS PASSED: ${sumiKanji.length} SUMI kanji, ${sumiVocab.length} vocab, ${Object.keys(strokesBundle).length} stroke paths, ${lessonsSeed.sentences.length} sentences, ${totalQuestions} quizzes, FSRS & Writing judge verified.`
);
