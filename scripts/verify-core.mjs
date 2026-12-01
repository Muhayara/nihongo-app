import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = '/tmp/nihongo-verify-core';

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
      skipLibCheck: true,
      ignoreDeprecations: '6.0',
      paths: { '@/*': [path.join(rootDir, 'src/*')] },
    },
    include: [
      path.join(rootDir, 'src/services/srs-scheduler.ts'),
      path.join(rootDir, 'src/services/quiz-generator.ts'),
      path.join(rootDir, 'src/constants/sop-colors.ts'),
      path.join(rootDir, 'src/types/nihongo.ts'),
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

const { computeNextSrsState, formatIntervalLabel } = await import(
  path.join(outDir, 'services/srs-scheduler.js')
);
const { generateContextualQuizzes } = await import(quizJsPath);

// 1. Verify seed datasets
const kanji = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/kanji_n5.json'), 'utf8')
);
assert.equal(kanji.length, 103, 'Expected exactly 103 Kanji N5');

const kana = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/kana.json'), 'utf8')
);
assert.equal(kana.length, 211, 'Expected 211 Kana items');

const lessonsSeed = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/lessons_seed.json'), 'utf8')
);
assert.equal(lessonsSeed.lessons.length, 11);
assert.equal(lessonsSeed.conversations.length, 11);
assert.equal(lessonsSeed.sentences.length, 40);

for (const s of lessonsSeed.sentences) {
  const joined = s.tokens.map((t) => t.surface).join('');
  assert.equal(joined, s.japanese, `Token join mismatch for ${s.id}`);
}

// 2. Verify SRS scheduler
const baseCard = { easeFactor: 2.5, intervalDays: 0, repetitions: 0 };
const now = 1_700_000_000_000;
const again = computeNextSrsState(baseCard, 'again', now);
assert.equal(again.repetitions, 0);
assert.equal(again.intervalDays, 0);
assert.equal(again.dueAt, now + 10 * 60 * 1000);

const good1 = computeNextSrsState(baseCard, 'good', now);
assert.equal(good1.intervalDays, 1);
const good2 = computeNextSrsState(good1, 'good', now);
assert.equal(good2.intervalDays, 3);
assert.equal(formatIntervalLabel(baseCard, 'again'), '10 mnt');
assert.equal(formatIntervalLabel(baseCard, 'easy'), '4 hari');

// 3. Verify Quiz generator across all sentences
let totalQuestions = 0;
for (const s of lessonsSeed.sentences) {
  const quizzes = generateContextualQuizzes(s);
  totalQuestions += quizzes.length;
  for (const q of quizzes) {
    assert.ok(q.options.includes(q.correctAnswer), `Missing correct answer in ${q.id}`);
    assert.ok(q.options.length >= 3, `Too few options in ${q.id}`);
  }
}
assert.ok(totalQuestions >= 80, `Expected >= 80 generated quiz questions, got ${totalQuestions}`);

fs.rmSync(outDir, { recursive: true, force: true });
console.log(
  `ALL CHECKS PASSED: ${kanji.length} kanji, ${kana.length} kana, ${lessonsSeed.sentences.length} sentences, ${totalQuestions} generated quizzes, SRS scheduler verified.`
);
