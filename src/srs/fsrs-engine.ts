import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
} from 'ts-fsrs';

export interface CardRec {
  due: number;
  stability: number;
  difficulty: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: State;
  last_review?: number;
  added: number;
}

export interface DayStat {
  reviews: number;
  correct: number;
  learned: number;
  written: number;
}

export interface StreakState {
  current: number;
  best: number;
  last: string | null;
}

const f = fsrs(
  generatorParameters({
    enable_fuzz: true,
    request_retention: 0.9,
    maximum_interval: 3650,
  })
);

const toCard = (r: CardRec): Card => ({
  due: new Date(r.due),
  stability: r.stability,
  difficulty: r.difficulty,
  scheduled_days: r.scheduled_days,
  learning_steps: r.learning_steps,
  reps: r.reps,
  lapses: r.lapses,
  state: r.state,
  last_review: r.last_review ? new Date(r.last_review) : undefined,
});

const fromCard = (c: Card, added: number): CardRec => ({
  due: c.due.getTime(),
  stability: c.stability,
  difficulty: c.difficulty,
  scheduled_days: c.scheduled_days,
  learning_steps: c.learning_steps,
  reps: c.reps,
  lapses: c.lapses,
  state: c.state,
  last_review: c.last_review?.getTime(),
  added,
});

export function learnCard(now = new Date()): CardRec {
  const card = createEmptyCard(now);
  return fromCard(f.next(card, now, Rating.Good).card, now.getTime());
}

export function gradeCard(rec: CardRec, rating: Grade, now = new Date()): CardRec {
  return fromCard(f.next(toCard(rec), now, rating).card, rec.added);
}

export function previewIntervals(
  rec: CardRec,
  now = new Date()
): Record<Grade, number> {
  const log = f.repeat(toCard(rec), now);
  return {
    [Rating.Again]: log[Rating.Again].card.due.getTime(),
    [Rating.Hard]: log[Rating.Hard].card.due.getTime(),
    [Rating.Good]: log[Rating.Good].card.due.getTime(),
    [Rating.Easy]: log[Rating.Easy].card.due.getTime(),
  } as Record<Grade, number>;
}

export function retrievabilityOf(rec: CardRec, now = new Date()): number {
  return f.retrievability(toCard(rec), now);
}

export { Rating, State };
export type { Grade };

export type Stage = 'seed' | 'sprout' | 'leaf' | 'flower' | 'fruit';

export const STAGES: { id: Stage; jp: string; en: string; id_: string }[] = [
  { id: 'seed', jp: '種', en: 'Seed', id_: 'Benih' },
  { id: 'sprout', jp: '芽', en: 'Sprout', id_: 'Tunas' },
  { id: 'leaf', jp: '葉', en: 'Leaf', id_: 'Daun' },
  { id: 'flower', jp: '花', en: 'Flower', id_: 'Bunga' },
  { id: 'fruit', jp: '実', en: 'Fruit', id_: 'Buah' },
];

export function stageOf(rec: CardRec | undefined): Stage | null {
  if (!rec) return null;
  if (
    rec.state === State.Learning ||
    rec.state === State.Relearning ||
    rec.stability < 1
  ) {
    return 'seed';
  }
  if (rec.stability < 7) return 'sprout';
  if (rec.stability < 30) return 'leaf';
  if (rec.stability < 120) return 'flower';
  return 'fruit';
}

export function humanInterval(ms: number, lang: 'en' | 'id') {
  const minutes = Math.max(1, Math.round(ms / 60000));
  if (minutes < 60) return lang === 'id' ? `${minutes} mnt` : `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return lang === 'id' ? `${hours} jam` : `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 30) return lang === 'id' ? `${days} hr` : `${days}d`;
  const months = Math.round(days / 30);
  if (months < 12) return lang === 'id' ? `${months} bln` : `${months}mo`;
  return lang === 'id' ? `${(days / 365).toFixed(1)} thn` : `${(days / 365).toFixed(1)}y`;
}

export function dayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function liveStreak(s: StreakState, now = new Date()): number {
  if (!s.last) return 0;
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getTime() - 86_400_000));
  return s.last === today || s.last === yesterday ? s.current : 0;
}

export function touchStreak(s: StreakState, now = new Date()): StreakState {
  const today = dayKey(now);
  if (s.last === today) return s;
  const yesterday = dayKey(new Date(now.getTime() - 86_400_000));
  const current = s.last === yesterday ? s.current + 1 : 1;
  return { current, best: Math.max(s.best, current), last: today };
}

export function dueKeys(
  cards: Record<string, CardRec>,
  now = Date.now(),
  aheadMs = 0
): string[] {
  return Object.entries(cards)
    .filter(([, c]) => c.due <= now + aheadMs)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([k]) => k);
}
