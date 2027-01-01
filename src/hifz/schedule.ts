/**
 * Spaced repetition for memorised portions. Each portion keeps its own interval; a clean recital lengthens it,
 * hesitation holds it, and forgetting brings it back tomorrow without losing everything built so far.
 */
export type Grade = 'forgot' | 'hesitant' | 'fluent';
export interface Portion { id: string; from: number; to: number; added: number; stage: 'learning' | 'review'; interval: number; ease: number; due: string; reviews: { at: number; grade: Grade }[]; weak: Record<number, number> }

export const addDays = (day: string, n: number) => { const [y, m, d] = day.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return t.toISOString().slice(0, 10); };
export const newPortion = (from: number, to: number, day: string, now = Date.now()): Portion => ({ id: `${from}-${to}`, from, to, added: now, stage: 'learning', interval: 0, ease: 2.3, due: day, reviews: [], weak: {} });

export function review(p: Portion, grade: Grade, day: string, weakAyahs: number[] = [], now = Date.now()): Portion {
  let { interval, ease, stage } = p;
  if (grade === 'forgot') { interval = 1; ease = Math.max(1.4, ease - 0.25); stage = 'learning'; }
  else if (grade === 'hesitant') { interval = Math.max(1, Math.round(interval * 1.2)); ease = Math.max(1.4, ease - 0.08); stage = interval >= 3 ? 'review' : stage; }
  else { interval = interval === 0 ? 1 : interval === 1 ? 3 : Math.min(120, Math.round(interval * ease)); ease = Math.min(2.8, ease + 0.05); stage = 'review'; }
  const weak = { ...p.weak };
  for (let a = p.from; a <= p.to; a++) { if (weakAyahs.includes(a)) weak[a] = (weak[a] ?? 0) + 1; else if (weak[a] && grade === 'fluent') { if (--weak[a] <= 0) delete weak[a]; } }
  return { ...p, interval, ease, stage, due: addDays(day, interval), weak, reviews: [...p.reviews, { at: now, grade }].slice(-60) };
}
export const isDue = (p: Portion, day: string) => p.due <= day;
/** Cuts a goal into portions close to `target` words, never splitting an ayah. */
export function divide(from: number, to: number, words: (i: number) => number, target: number): [number, number][] {
  const out: [number, number][] = []; let start = from; let n = 0;
  for (let i = from; i <= to; i++) { n += words(i); if (n >= target || i === to) { out.push([start, i]); start = i + 1; n = 0; } }
  return out;
}
/** The last ayah of one good sitting that starts here: about forty words, whole ayahs, and never past `end`. */
export function sitting(from: number, end: number, words: (i: number) => number, target = 40): number { let to = from, n = words(from); while (to < end && n + words(to + 1) <= target) n += words(++to); return to; }
