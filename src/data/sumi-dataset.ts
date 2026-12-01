import kanjiRaw from '@/data/sumi/kanji.json';
import strokesRaw from '@/data/sumi/strokes_bundle.json';
import vocabRaw from '@/data/sumi/vocab.json';
import { ItemKey, Level, SumiKanji, SumiStrokes, SumiVocab } from '@/types/sumi';

export interface SumiDataset {
  kanji: SumiKanji[];
  vocab: SumiVocab[];
  kanjiByChar: Map<string, SumiKanji>;
  vocabById: Map<string, SumiVocab>;
  vocabByKanji: Map<string, SumiVocab[]>;
  curriculum: ItemKey[];
}

const strokesMap = strokesRaw as unknown as Record<string, SumiStrokes>;

let cachedDataset: SumiDataset | null = null;

function buildCurriculum(kanji: SumiKanji[], vocab: SumiVocab[]): ItemKey[] {
  const position = new Map<string, number>();
  const range = new Map<Level, [number, number]>();
  let pos = 0;
  for (const lv of [5, 4, 3, 2] as Level[]) {
    const start = pos;
    for (const k of kanji.filter((x) => x.lv === lv).sort((a, b) => a.f - b.f)) {
      position.set(k.c, pos++);
    }
    range.set(lv, [start, Math.max(pos - 1, start)]);
  }
  const items: { key: ItemKey; p: number }[] = kanji.map((k) => ({
    key: `k:${k.c}` as ItemKey,
    p: position.get(k.c)!,
  }));
  const han = /\p{Script=Han}/u;
  for (const lv of [5, 4, 3, 2] as Level[]) {
    const [start, end] = range.get(lv)!;
    const words = vocab.filter((v) => v.lv === lv);
    const kanaOnly = words.filter((v) => !han.test(v.w));
    const from = start + Math.min(8, (end - start) / 4);
    kanaOnly.forEach((v, i) =>
      items.push({
        key: `v:${v.id}`,
        p: from + ((i + 0.5) / kanaOnly.length) * (end - from) + 0.25,
      })
    );
    for (const v of words) {
      if (!han.test(v.w)) continue;
      const outside = [...v.w].some((ch) => han.test(ch) && !position.has(ch));
      const last = Math.max(start, ...v.k.map((c) => position.get(c) ?? end));
      items.push({
        key: `v:${v.id}`,
        p: (outside ? Math.max(end, last) : last) + 0.5,
      });
    }
  }
  return items.sort((a, b) => a.p - b.p).map((i) => i.key);
}

export function getSumiDataset(): SumiDataset {
  if (cachedDataset) return cachedDataset;

  const kanji = kanjiRaw as SumiKanji[];
  const vocab = vocabRaw as SumiVocab[];
  const vocabByKanji = new Map<string, SumiVocab[]>();

  for (const v of vocab) {
    for (const c of v.k) {
      let arr = vocabByKanji.get(c);
      if (!arr) {
        arr = [];
        vocabByKanji.set(c, arr);
      }
      arr.push(v);
    }
  }

  cachedDataset = {
    kanji,
    vocab,
    kanjiByChar: new Map(kanji.map((k) => [k.c, k])),
    vocabById: new Map(vocab.map((v) => [v.id, v])),
    vocabByKanji,
    curriculum: buildCurriculum(kanji, vocab),
  };
  return cachedDataset;
}

export function getStrokesForChar(char: string | undefined): SumiStrokes | null {
  if (!char) return null;
  const cp = char.codePointAt(0);
  if (!cp) return null;
  const hex = cp.toString(16).padStart(5, '0');
  return strokesMap[hex] ?? null;
}

export function levelOfKey(key: ItemKey, data: SumiDataset): Level | undefined {
  return key.startsWith('k:')
    ? data.kanjiByChar.get(key.slice(2))?.lv
    : data.vocabById.get(key.slice(2))?.lv;
}

export function nextSumiLessons(
  data: SumiDataset,
  cards: Record<string, unknown>,
  levels: Level[],
  limit: number
): ItemKey[] {
  const out: ItemKey[] = [];
  for (const key of data.curriculum) {
    if (out.length >= limit) break;
    if (cards[key]) continue;
    const lv = levelOfKey(key, data);
    if (lv && levels.includes(lv)) out.push(key);
  }
  return out;
}
