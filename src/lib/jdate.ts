const DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
export const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export function kanjiNumber(n: number): string {
  if (n === 0) return DIGITS[0];
  let out = '';
  const units: [number, string][] = [
    [1000, '千'],
    [100, '百'],
    [10, '十'],
  ];
  let rest = n;
  for (const [value, mark] of units) {
    const d = Math.floor(rest / value);
    if (d) out += (d > 1 ? DIGITS[d] : '') + mark;
    rest %= value;
  }
  return out + (rest ? DIGITS[rest] : '');
}

export function japaneseDate(d = new Date()) {
  const reiwa = d.getFullYear() - 2018;
  return {
    era: `令和${reiwa === 1 ? '元' : kanjiNumber(reiwa)}年`,
    day: `${kanjiNumber(d.getMonth() + 1)}月${kanjiNumber(d.getDate())}日`,
    weekday: `${WEEKDAYS[d.getDay()]}曜日`,
  };
}

export type GreetingKey = 'morning' | 'day' | 'evening';

export function greeting(d = new Date()): { jp: string; key: GreetingKey } {
  const h = d.getHours();
  if (h >= 4 && h < 11) return { jp: 'おはよう', key: 'morning' };
  if (h >= 11 && h < 18) return { jp: 'こんにちは', key: 'day' };
  return { jp: 'こんばんは', key: 'evening' };
}

export function dailyIndex(length: number, d = new Date(), salt = 0) {
  let h = 2166136261 ^ salt;
  for (const ch of `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`) {
    h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  }
  return (h >>> 0) % Math.max(length, 1);
}
