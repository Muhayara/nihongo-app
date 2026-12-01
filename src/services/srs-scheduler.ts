import type { SrsCardRecord } from '@/types/nihongo';

export type SrsQuality = 'again' | 'hard' | 'good' | 'easy';

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeNextSrsState(
  card: Pick<SrsCardRecord, 'easeFactor' | 'intervalDays' | 'repetitions'>,
  quality: SrsQuality,
  now = Date.now()
): {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
} {
  let ease = card.easeFactor || 2.5;
  let reps = card.repetitions || 0;
  let interval = card.intervalDays || 0;

  if (quality === 'again') {
    reps = 0;
    interval = 0;
    ease = Math.max(1.3, ease - 0.2);
    return {
      easeFactor: ease,
      intervalDays: interval,
      repetitions: reps,
      dueAt: now + 10 * 60 * 1000, // 10 minutes
    };
  }

  if (quality === 'hard') {
    ease = Math.max(1.3, ease - 0.15);
    interval = reps === 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
    reps += 1;
  } else if (quality === 'good') {
    if (reps === 0) {
      interval = 1;
    } else if (reps === 1) {
      interval = 3;
    } else {
      interval = Math.round(interval * ease);
    }
    reps += 1;
  } else {
    // easy
    ease = ease + 0.15;
    if (reps === 0) {
      interval = 4;
    } else {
      interval = Math.round(Math.max(2, interval) * ease * 1.3);
    }
    reps += 1;
  }

  return {
    easeFactor: Number(ease.toFixed(2)),
    intervalDays: interval,
    repetitions: reps,
    dueAt: now + interval * DAY_MS,
  };
}

export function formatIntervalLabel(
  card: Pick<SrsCardRecord, 'easeFactor' | 'intervalDays' | 'repetitions'>,
  quality: SrsQuality
): string {
  if (quality === 'again') {
    return '10 mnt';
  }
  const next = computeNextSrsState(card, quality);
  if (next.intervalDays <= 1) {
    return '1 hari';
  }
  return `${next.intervalDays} hari`;
}
