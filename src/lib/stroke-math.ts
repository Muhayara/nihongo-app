export type Pt = [number, number];

const SAMPLES = 32;

function cubicPoint(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return [
    mt2 * mt * p0[0] + 3 * mt2 * t * p1[0] + 3 * mt * t2 * p2[0] + t2 * t * p3[0],
    mt2 * mt * p0[1] + 3 * mt2 * t * p1[1] + 3 * mt * t2 * p2[1] + t2 * t * p3[1],
  ];
}

function quadPoint(p0: Pt, p1: Pt, p2: Pt, t: number): Pt {
  const mt = 1 - t;
  return [
    mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
    mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
  ];
}

/** Pure-JS SVG path sampler for KanjiVG paths (supports M/m, C/c, S/s, Q/q, L/l, H/h, V/v). */
export function sampleSvgPath(d: string): { points: Pt[]; length: number } {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) ?? [];
  const rawPts: Pt[] = [];
  let idx = 0;
  let cmd = '';
  let cur: Pt = [0, 0];
  let lastCtrl: Pt | null = null;

  const nextNum = () => parseFloat(tokens[idx++]);
  const isCmd = (tok: string | undefined) => Boolean(tok && /^[a-zA-Z]$/.test(tok));

  while (idx < tokens.length) {
    if (isCmd(tokens[idx])) {
      cmd = tokens[idx++];
    }
    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();

    if (upper === 'M') {
      const x = nextNum() + (rel ? cur[0] : 0);
      const y = nextNum() + (rel ? cur[1] : 0);
      cur = [x, y];
      rawPts.push(cur);
      lastCtrl = null;
      cmd = rel ? 'l' : 'L';
    } else if (upper === 'L') {
      const x = nextNum() + (rel ? cur[0] : 0);
      const y = nextNum() + (rel ? cur[1] : 0);
      for (let s = 1; s <= 6; s++) {
        rawPts.push([
          cur[0] + ((x - cur[0]) * s) / 6,
          cur[1] + ((y - cur[1]) * s) / 6,
        ]);
      }
      cur = [x, y];
      lastCtrl = null;
    } else if (upper === 'H') {
      const x = nextNum() + (rel ? cur[0] : 0);
      for (let s = 1; s <= 4; s++) {
        rawPts.push([cur[0] + ((x - cur[0]) * s) / 4, cur[1]]);
      }
      cur = [x, cur[1]];
      lastCtrl = null;
    } else if (upper === 'V') {
      const y = nextNum() + (rel ? cur[1] : 0);
      for (let s = 1; s <= 4; s++) {
        rawPts.push([cur[0], cur[1] + ((y - cur[1]) * s) / 4]);
      }
      cur = [cur[0], y];
      lastCtrl = null;
    } else if (upper === 'C') {
      const x1 = nextNum() + (rel ? cur[0] : 0);
      const y1 = nextNum() + (rel ? cur[1] : 0);
      const x2 = nextNum() + (rel ? cur[0] : 0);
      const y2 = nextNum() + (rel ? cur[1] : 0);
      const x = nextNum() + (rel ? cur[0] : 0);
      const y = nextNum() + (rel ? cur[1] : 0);
      const p0 = cur;
      const p1: Pt = [x1, y1];
      const p2: Pt = [x2, y2];
      const p3: Pt = [x, y];
      for (let s = 1; s <= 10; s++) {
        rawPts.push(cubicPoint(p0, p1, p2, p3, s / 10));
      }
      cur = p3;
      lastCtrl = p2;
    } else if (upper === 'S') {
      const rx1 = lastCtrl ? 2 * cur[0] - lastCtrl[0] : cur[0];
      const ry1 = lastCtrl ? 2 * cur[1] - lastCtrl[1] : cur[1];
      const x2 = nextNum() + (rel ? cur[0] : 0);
      const y2 = nextNum() + (rel ? cur[1] : 0);
      const x = nextNum() + (rel ? cur[0] : 0);
      const y = nextNum() + (rel ? cur[1] : 0);
      const p0 = cur;
      const p1: Pt = [rx1, ry1];
      const p2: Pt = [x2, y2];
      const p3: Pt = [x, y];
      for (let s = 1; s <= 10; s++) {
        rawPts.push(cubicPoint(p0, p1, p2, p3, s / 10));
      }
      cur = p3;
      lastCtrl = p2;
    } else if (upper === 'Q') {
      const x1 = nextNum() + (rel ? cur[0] : 0);
      const y1 = nextNum() + (rel ? cur[1] : 0);
      const x = nextNum() + (rel ? cur[0] : 0);
      const y = nextNum() + (rel ? cur[1] : 0);
      const p0 = cur;
      const p1: Pt = [x1, y1];
      const p2: Pt = [x, y];
      for (let s = 1; s <= 10; s++) {
        rawPts.push(quadPoint(p0, p1, p2, s / 10));
      }
      cur = p2;
      lastCtrl = p1;
    } else {
      idx++;
    }
  }

  if (rawPts.length === 0) {
    return { points: Array.from({ length: SAMPLES }, () => [54, 54] as Pt), length: 0 };
  }
  return resamplePoints(rawPts);
}

export function resamplePoints(points: Pt[]): { points: Pt[]; length: number } {
  const dists = [0];
  for (let i = 1; i < points.length; i++) {
    dists.push(
      dists[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
    );
  }
  const total = dists[dists.length - 1];
  if (total === 0) {
    return { points: Array.from({ length: SAMPLES }, () => points[0]), length: 0 };
  }
  const out: Pt[] = [];
  let j = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const target = (total * i) / (SAMPLES - 1);
    while (j < dists.length - 2 && dists[j + 1] < target) j++;
    const span = dists[j + 1] - dists[j] || 1;
    const f = (target - dists[j]) / span;
    out.push([
      points[j][0] + (points[j + 1][0] - points[j][0]) * f,
      points[j][1] + (points[j + 1][1] - points[j][1]) * f,
    ]);
  }
  return { points: out, length: total };
}

const meanDistance = (a: Pt[], b: Pt[]) =>
  a.reduce((sum, p, i) => sum + Math.hypot(p[0] - b[i][0], p[1] - b[i][1]), 0) / a.length;

export type StrokeResult = 'ok' | 'direction' | 'miss';

export function judgeStroke(
  user: Pt[],
  expected: { points: Pt[]; length: number }
): StrokeResult {
  const u = resamplePoints(user);
  const e = expected.points;
  const isDot = expected.length < 14;
  const forward = meanDistance(u.points, e);
  const backward = meanDistance(u.points, [...e].reverse());
  const startOk =
    Math.hypot(u.points[0][0] - e[0][0], u.points[0][1] - e[0][1]) < 26;
  const endOk =
    Math.hypot(
      u.points[SAMPLES - 1][0] - e[SAMPLES - 1][0],
      u.points[SAMPLES - 1][1] - e[SAMPLES - 1][1]
    ) < 26;
  const longEnough = isDot || u.length > expected.length * 0.32;
  if (forward < (isDot ? 20 : 15) && (isDot || (startOk && endOk)) && longEnough) {
    return 'ok';
  }
  if (!isDot && backward < 15 && longEnough) {
    return 'direction';
  }
  return 'miss';
}
