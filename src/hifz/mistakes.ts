import { wordCount } from '../data/quran';
import { MEMORY } from '../recite/judge';
import type { Take } from '../state/hifz';
/** A word that has been missed before. */
export interface Mistake { ayah: number; word: number; times: number; last: number; /** Times it was said right since. */ since: number; kind: string }
/** Said right this many times in a row, a word is no longer a mistake. */
export const SETTLED = 3;
/** Every word still unsettled, worked out from past recitations, hardest first. */
export function mistakes(takes: readonly Take[]): Mistake[] {
  const open = new Map<string, Mistake>();
  for (const t of [...takes].sort((a, b) => a.at - b.at)) {
    const bad = new Map<string, { ayah: number; word: number; kind: string }>();
    for (const s of t.slips) { if (!MEMORY.has(s.kind)) continue; let a = s.ayah, w = s.word; for (let i = 0; i < (s.words ?? 1); i++) { if (w >= wordCount(a)) { a++; w = 0; } if (a > t.to) break; bad.set(`${a}:${w}`, { ayah: a, word: w, kind: s.kind }); w++; } }
    let n = 0; const until = new Map<number, number>(); for (let a = t.from; a <= t.to && n < t.words; a++) { until.set(a, t.words - n); n += wordCount(a); }
    for (const [k, m] of open) if (!bad.has(k) && m.word < (until.get(m.ayah) ?? 0) && ++m.since >= SETTLED) open.delete(k);
    for (const [k, b] of bad) { const m = open.get(k); open.set(k, { ...b, times: (m?.times ?? 0) + 1, last: t.at, since: 0 }); }
  }
  return [...open.values()].sort((a, b) => b.times - b.since - (a.times - a.since) || b.last - a.last);
}
/** The same, gathered by ayah. */
export function byAyah(list: readonly Mistake[]) { const m = new Map<number, Mistake[]>(); for (const x of list) m.set(x.ayah, [...(m.get(x.ayah) ?? []), x]); return [...m].map(([ayah, words]) => ({ ayah, words, times: Math.max(...words.map((w) => w.times)), last: Math.max(...words.map((w) => w.last)) })).sort((a, b) => b.times - a.times || b.last - a.last); }
/** Share of words said right, from 0 to 1. */
export function accuracy(t: Take) { if (!t.words) return 0; const bad = t.slips.filter((s) => MEMORY.has(s.kind) && !s.fixed).reduce((n, s) => n + (s.words ?? 1), 0); return Math.max(0, 1 - bad / t.words); }
