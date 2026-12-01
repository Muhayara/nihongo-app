export type Level = 5 | 4 | 3 | 2;
export const LEVELS: Level[] = [5, 4, 3, 2];

export interface SumiKanji {
  c: string;
  lv: Level;
  s: number;
  g: number | null;
  f: number;
  m: string[];
  on: string[];
  kun: string[];
}

export interface SumiVocab {
  id: string;
  w: string;
  r: string;
  m: string;
  lv: Level;
  k: string[];
}

export interface SumiStrokes {
  s: string[];
  n: [number, number][];
  p: { e: string; r?: boolean }[];
}

export type ItemKey = `k:${string}` | `v:${string}`;
