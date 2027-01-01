import { SURAHS, refOf, surahOf } from '../data/quran';
import type { Mistake } from '../hifz/mistakes';
import type { Portion } from '../hifz/schedule';
/** One sitting with one surah on the page. Kept on this device only. */
export interface Sat { s: number; /** Where it was left. */ a: number; from: number; at: number }
const SITTING = 45 * 60000; export const REAL = 45000;
/** Keeps the sitting going, or begins another. */
export function sat(log: Sat[], ayah: number, now: number): Sat[] { const s = surahOf(ayah).n; const l = log[log.length - 1]; if (l && l.s === s && now - l.at < SITTING) return [...log.slice(0, -1), { ...l, a: ayah, at: now }]; const kept = l && l.at - l.from < 4000 ? log.slice(0, -1) : log; return [...kept, { s, a: ayah, from: now, at: now }].slice(-300); }
export interface Known { now: Date; reads: Sat[]; lastRead: number | null; heard: { reciter: string; surah: number; ayah: number; at: number }[]; playing: boolean; due: Portion[]; mistakes: Mistake[]; /** Pages left today in the plan to finish the Quran. */ pagesLeft: number | null; readToday: boolean; run: number; /** False when remembering is switched off. */ learn: boolean }
export interface Next { id: string; icon: 'hifz' | 'repeat' | 'play' | 'book'; title: string; why: string; to?: string; play?: { reciter: string; ayah: number }; weight: number }
const dayOf = (t: number) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000); const DAY = 86400000;
const part = (h: number) => (h < 5 || h >= 21 ? 'at night' : h < 12 ? 'in the morning' : h < 17 ? 'in the afternoon' : 'in the evening');
/** A surah read on three different days at about this hour, or on the same day of three weeks. */
function habit(k: Known): { s: number; why: string } | null {
  const hour = k.now.getHours(), dow = k.now.getDay(), day = dayOf(k.now.getTime()); const real = k.reads.filter((r) => r.at - r.from >= REAL && dayOf(r.at) !== day); const hours = new Map<number, Set<number>>(), weeks = new Map<number, Set<number>>(); const add = (m: Map<number, Set<number>>, s: number, d: number) => { const x = m.get(s) ?? new Set<number>(); x.add(d); m.set(s, x); };
  for (const r of real) { const t = new Date(r.at); const gap = Math.abs(t.getHours() - hour); if (Math.min(gap, 24 - gap) <= 1) add(hours, r.s, dayOf(r.at)); if (t.getDay() === dow) add(weeks, r.s, dayOf(r.at)); }
  const top = (m: Map<number, Set<number>>) => [...m].filter(([, d]) => d.size >= 3).sort((a, b) => b[1].size - a[1].size)[0]?.[0]; const today = new Set(k.reads.filter((r) => dayOf(r.at) === day && r.at - r.from >= REAL).map((r) => r.s));
  const w = top(weeks), h = top(hours); if (w && w !== h && !today.has(w)) return { s: w, why: `You often read it on a ${k.now.toLocaleDateString('en', { weekday: 'long' })}` }; if (h && !today.has(h)) return { s: h, why: `You often read it ${part(hour)}` }; return null;
}
/** What would help most now, best first. Only from what the person has really done, and each says why. */
export function upNext(k: Known, limit = 3): Next[] {
  const out: Next[] = []; const now = k.now.getTime(); const hour = k.now.getHours(); const day = dayOf(now); const name = (s: number) => SURAHS[s - 1].name;
  const seen = (s: number) => k.reads.some((r) => r.s === s && dayOf(r.at) === day && r.at - r.from >= REAL) || k.heard.some((r) => r.surah === s && dayOf(r.at) === day && refOf(r.ayah).ayah > 20);
  const due = [...k.due].sort((a, b) => Object.keys(b.weak).length - Object.keys(a.weak).length || (a.due < b.due ? -1 : 1))[0];
  if (due) { const s = surahOf(due.from); const a = refOf(due.from).ayah, b = refOf(due.to).ayah; out.push({ id: 'due', icon: 'hifz', title: due.reviews.length ? `Go over ${s.name} ${a === b ? a : `${a} to ${b}`}` : `Learn ${s.name} ${a === b ? a : `${a} to ${b}`}`, why: k.due.length > 1 ? `The one that needs you most, of ${k.due.length} for today` : 'Your lesson for today', to: `/learn?from=${due.from}&to=${due.to}`, weight: 80 }); }
  if (k.learn) {
    const h = habit(k); if (h) out.push({ id: 'habit', icon: 'book', title: `Read ${name(h.s)}`, why: h.why, to: `/read?ayah=${SURAHS[h.s - 1].first}`, weight: 90 });
    const l = k.heard[0]; if (l && !k.playing && now - l.at < 10 * DAY) { const s = SURAHS[l.surah - 1]; const n = refOf(l.ayah).ayah; if (n > 1 && n < s.count) out.push({ id: 'heard', icon: 'play', title: `Carry on listening to ${s.name}`, why: `You stopped at ayah ${n} of ${s.count}`, play: { reciter: l.reciter, ayah: l.ayah }, weight: now - l.at < 2 * DAY ? 72 : 55 }); }
    const here = k.lastRead === null ? 0 : surahOf(k.lastRead).n; const left = [...k.reads].reverse().find((r, i, all) => r.s !== here && r.at - r.from >= REAL && now - r.at < 14 * DAY && all.findIndex((x) => x.s === r.s) === i && refOf(r.a).ayah > 5 && refOf(r.a).ayah < SURAHS[r.s - 1].count - 2); if (left) out.push({ id: 'left', icon: 'book', title: `Finish ${name(left.s)}`, why: `You left it at ayah ${refOf(left.a).ayah} of ${SURAHS[left.s - 1].count}`, to: `/read?ayah=${left.a}`, weight: 45 });
  }
  const words = k.mistakes.length; if (words) { const m = k.mistakes[0]; out.push({ id: 'mistakes', icon: 'repeat', title: words === 1 ? 'Put one word right' : `Put ${words} words right`, why: `Hardest: ${surahOf(m.ayah).name}, ayah ${refOf(m.ayah).ayah}`, to: '/mistakes', weight: 60 + Math.min(10, m.times * 2) }); }
  if (k.now.getDay() === 5 && hour >= 4 && hour < 18 && !seen(18) && !out.some((x) => x.id === 'habit' && x.title.includes(name(18)))) out.push({ id: 'friday', icon: 'book', title: `Read ${name(18)}`, why: 'Many people read it on Friday', to: `/read?ayah=${SURAHS[17].first}`, weight: 75 });
  if (k.pagesLeft && hour >= 15) out.push({ id: 'plan', icon: 'book', title: k.pagesLeft === 1 ? 'Read one more page' : `Read ${k.pagesLeft} more pages`, why: 'To stay on time with your plan to finish', to: '/khatm', weight: 65 });
  if (!k.readToday && k.run >= 3 && hour >= 18) out.push({ id: 'run', icon: 'book', title: 'Read a little today', why: `You have come ${k.run} days in a row`, to: k.lastRead !== null ? `/read?ayah=${k.lastRead}` : '/quran', weight: 70 });
  return out.sort((a, b) => b.weight - a.weight).slice(0, limit);
}
/** What reading has shown, in plain sentences. */
export function readingHabits(reads: readonly Sat[], now: Date): string[] { const real = reads.filter((r) => r.at - r.from >= REAL && now.getTime() - r.at < 60 * DAY); const out: string[] = []; const n = new Map<number, Set<number>>(); for (const r of real) { const x = n.get(r.s) ?? new Set<number>(); x.add(dayOf(r.at)); n.set(r.s, x); } const top = [...n].filter(([, d]) => d.size >= 3).sort((a, b) => b[1].size - a[1].size).slice(0, 3); if (top.length) out.push(`Often reads ${top.map(([s]) => SURAHS[s - 1].name).join(', ')}`); if (real.length >= 6) { const c = new Map<string, number>(); for (const r of real) { const p = part(new Date(r.at).getHours()); c.set(p, (c.get(p) ?? 0) + 1); } const [p, x] = [...c].sort((a, b) => b[1] - a[1])[0]; if (x / real.length >= 0.5) out.push(`Usually reads ${p}`); } return out; }
