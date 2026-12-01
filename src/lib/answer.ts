import { toHiragana } from 'wanakana';

import { SumiKanji, SumiVocab } from '@/types/sumi';

export function normalizeKana(text: string): string {
  return toHiragana(text.trim().toLowerCase(), { passRomaji: false }).replace(
    /[\s・.,、。-]/g,
    ''
  );
}

export function kanjiReadings(k: SumiKanji): string[] {
  const out = new Set<string>();
  for (const on of k.on) out.add(normalizeKana(on));
  for (const kun of k.kun) {
    const clean = kun.replace(/^-|-$/g, '');
    const [stem, okurigana] = clean.split('.');
    out.add(normalizeKana(stem));
    if (okurigana) out.add(normalizeKana(stem + okurigana));
  }
  out.delete('');
  return [...out];
}

export const kunPlain = (r: string) => r.replace(/^-|-$/g, '').replace('.', '');

export const vocabReadings = (v: SumiVocab) => [normalizeKana(v.r)];

function normalizeMeaning(text: string): string {
  return text
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/^\s*(to|a|an|the)\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function meaningVariants(meanings: string[]): string[] {
  const out = new Set<string>();
  for (const m of meanings) {
    for (const part of m.split(/[,;/]/)) {
      const clean = normalizeMeaning(part);
      if (clean) out.add(clean);
    }
    const whole = normalizeMeaning(m);
    if (whole) out.add(whole);
  }
  return [...out];
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

export type Verdict = 'exact' | 'close' | 'wrong';

export function checkMeaning(input: string, accepted: string[]): Verdict {
  const value = normalizeMeaning(input);
  if (!value) return 'wrong';
  if (accepted.includes(value)) return 'exact';
  const tolerance = value.length <= 3 ? 0 : value.length <= 7 ? 1 : 2;
  return accepted.some((a) => editDistance(value, a) <= tolerance) ? 'close' : 'wrong';
}

export function checkReading(input: string, accepted: string[]): Verdict {
  const value = normalizeKana(input);
  return value && accepted.includes(value) ? 'exact' : 'wrong';
}

export const meaningsOf = (item: SumiKanji | SumiVocab) =>
  'c' in item ? item.m : [item.m];
