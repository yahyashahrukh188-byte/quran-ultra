import { describe, expect, it, vi } from 'vitest';
import { indexOfKey, wordCount } from '../src/data/quran';
import { Coach, gradeOf, lesson, next, passed, pieces, type Result, type Tools } from '../src/hifz/coach';
import { sitting } from '../src/hifz/schedule';
import { Pulse, Track } from '../src/recite/track';
import { loudness } from '../src/recite/types';
import type { ReciteEvent } from '../src/recite/types';
const a = (k: string) => indexOfKey(k)!; const ok: Result = { wrong: [], helps: {}, complete: true };

describe('a lesson', () => {
  it('takes a few words at a time, whole ayahs, all of them', () => { for (const [f, t] of [['112:1', '112:4'], ['67:1', '67:5'], ['36:1', '36:12'], ['2:255', '2:255'], ['103:1', '103:3']]) { const p = pieces(a(f), a(t), wordCount); expect(p[0][0]).toBe(a(f)); expect(p[p.length - 1][1]).toBe(a(t)); p.slice(1).forEach((x, i) => expect(x[0]).toBe(p[i][1] + 1)); } });
  it('hears, reads, recalls, joins, then recites all', () => { expect(lesson([[1, 1], [2, 2], [3, 3]], false).map((s) => `${s.kind}${s.from}-${s.to}`)).toEqual(['hear1-1', 'read1-1', 'recall1-1', 'hear2-2', 'read2-2', 'recall2-2', 'join1-2', 'hear3-3', 'read3-3', 'recall3-3', 'whole1-3']); expect(lesson([[1, 1]], false).map((s) => s.kind)).toEqual(['hear', 'read', 'whole']); expect(lesson([[1, 1], [2, 2]], true).map((s) => s.kind)).toEqual(['whole']); });
  it('goes back only over what slipped', () => { const l: [number, number][] = [[1, 1], [2, 2], [3, 3]]; const n = next(lesson(l, true), 0, { ...ok, wrong: [2] }, 1, l); expect(n.steps.map((s) => `${s.kind}${s.from}`)).toEqual(['whole1', 'hear2', 'recall2', 'whole1']); expect(n.weak).toEqual([2]); expect(next(n.steps, 3, { ...ok, wrong: [2] }, 2, l).steps.length).toBe(4); });
  it('allows one whispered word and no more', () => { expect(passed({ ...ok, helps: { 1: 1 } })).toBe(true); expect(passed({ ...ok, helps: { 1: 2 } })).toBe(false); expect(passed({ ...ok, complete: false })).toBe(false); });
  it('grades from reciting all of it', () => { expect(gradeOf([ok])).toBe('fluent'); expect(gradeOf([{ ...ok, helps: { 1: 1 } }])).toBe('hesitant'); expect(gradeOf([{ ...ok, wrong: [1, 2] }, ok])).toBe('hesitant'); expect(gradeOf([{ ...ok, wrong: [1, 2] }])).toBe('forgot'); expect(gradeOf([{ ...ok, skipped: true }])).toBe('forgot'); });
  it('suggests one good sitting inside the surah', () => { const s = sitting(a('67:1'), a('67:30'), wordCount); expect(s).toBeGreaterThan(a('67:1')); expect(sitting(a('112:1'), a('112:4'), wordCount)).toBe(a('112:4')); expect(sitting(a('2:282'), a('2:286'), wordCount)).toBe(a('2:282')); });
});
describe('listening to silence', () => {
  const run = (f: (t: number, p: Pulse) => void, total = 5, ms = 30000) => { const p = new Pulse(0); for (let t = 0; t < ms; t += 50) { f(t, p); const s = p.state(total, t); if (s !== 'on') return [s, t] as const; } return ['on', ms] as const; };
  it('ends soon after the last word', () => { const [s, t] = run((t, p) => { p.level(t < 4000 ? 0.7 : 0.1, t); if (t % 800 === 0 && t < 4000) p.word(t / 800, t); }); expect(s).toBe('done'); expect(t).toBeLessThan(5300); });
  it('does not hurry a long madd', () => { expect(run((t, p) => { p.level(0.7, t); if (t === 500) p.word(0, t); }, 5, 9000)[0]).toBe('on'); });
  it('helps when the voice stops in the middle', () => { const [s, t] = run((t, p) => { p.level(t < 2000 ? 0.7 : 0.1, t); if (t === 1500) p.word(1, t); }); expect(s).toBe('stuck'); expect(t).toBeLessThan(6500); });
  it('hears a soft voice in a quiet room', () => { const p = new Pulse(0); let s = 'on'; for (let t = 0; t < 20000 && s === 'on'; t += 50) { p.level(t % 1000 < 800 ? loudness(-52 + (t % 3)) : loudness(-69), t); if (t === 1000) p.word(0, t); if (t < 11000) s = p.state(9, t); } expect(s).toBe('on'); expect(p.voice).toBe(true); expect(p.noisy).toBe(false); });
  it('notices a crowd, and not a long breath of recitation in a quiet room', () => { const go = (f: (t: number) => number) => { const p = new Pulse(0); for (let t = 0; t < 30000; t += 50) p.level(loudness(f(t)), t); return p.noisy; }; expect(go((t) => -36 + 4 * Math.sin(t / 130) + 2 * Math.sin(t / 777))).toBe(true); expect(go((t) => (t % 4000 < 3500 ? -24 + 3 * Math.sin(t / 130) : -60))).toBe(false); });
  it('pauses when nobody is there', () => { const p = new Pulse(0); for (let t = 0; t < 26000; t += 100) { p.level(0.1, t); if (p.state(5, t) === 'stuck') p.rest(t); } expect(p.state(5, 26000)).toBe('away'); });
});
/** A pretend student. Each turn follows a script: the words said, as positions, `!n` for a wrong word, and nothing more once it runs out. */
function student(from: string, to: string, known: boolean, script: (turn: number, track: Track) => (number | string)[]) {
  let clock = 0, turn = 0; const log: string[] = []; let tick: (() => void) | null = null; const finish = vi.fn();
  const tools: Tools = { words: wordCount, now: () => clock, wait: async (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; tick?.(); } await Promise.resolve(); }, play: async (x, y) => { log.push(`play ${x - a(from)}-${y - a(from)}`); }, hush: () => {}, ready: async () => {}, turn: () => {}, slip: () => { log.push('slip'); }, well: () => { log.push('well'); }, finish,
    listen: async (x, y, tell: (e: ReciteEvent) => void, level) => { const map = new Track(x, y); const words = script(turn++, map); let i = 0, due = clock + 600; log.push(`listen ${x - a(from)}-${y - a(from)}`); tick = () => { level(i < words.length ? 0.7 : 0.08); if (i < words.length && clock >= due) { const w = words[i++]; due = clock + 500; const k = Number(String(w).replace('!', '')); const ay = map.ayahAt(k); const at = { ayah: ay, word: k - map.offset[ay] }; if (String(w).startsWith('!')) tell({ kind: 'check', id: `${k}`, state: 'confirmed', error: 'wrong_word', confidence: 0.95, ...at }); tell({ kind: 'at', confidence: 1, ...at }); } }; return { stop: async () => { tick = null; } }; } };
  const c = new Coach(a(from), a(to), known, tools); return { c, log, finish };
}
const all = (_: number, t: Track) => Array.from({ length: t.total }, (_, i) => i);
describe('the coach', () => {
  it('leads a whole lesson with nobody touching the phone', async () => { const s = student('112:1', '112:4', false, all); await s.c.start(); expect(s.c.view.phase).toBe('done'); expect(s.finish).toHaveBeenCalledWith('fluent', [], expect.any(Track)); expect(s.log.filter((x) => x === 'slip')).toEqual([]); expect(s.c.view.learned.length).toBe(s.c.list.length); });
  it('plays again what went wrong, then hears it once more', async () => { const s = student('112:1', '112:4', true, (n, t) => (n === 0 ? [0, 1, '!2', ...Array.from({ length: t.total - 3 }, (_, i) => i + 3)] : all(n, t))); await s.c.start(); expect(s.log[1]).toBe('slip'); expect(s.log[2]).toMatch(/^play 0/); expect(s.finish).toHaveBeenCalledWith('hesitant', [a('112:1')], expect.any(Track)); });
  it('whispers the next word to someone who is stuck, and does not wait for ever', async () => { const s = student('112:1', '112:4', true, () => [0, 1]); const seen: number[] = []; s.c.on((v) => v.track && seen.push(v.track.shown)); await s.c.start(); expect(Math.max(...seen)).toBeGreaterThanOrEqual(2); expect(s.finish).toHaveBeenCalledWith('forgot', expect.arrayContaining([a('112:1')]), expect.anything()); });
  it('stops listening when it is closed', async () => { const s = student('112:1', '112:4', true, () => [0]); const stop = vi.fn(); s.c.on((v) => { if (v.phase === 'turn') { stop(); void s.c.close(); } }); await s.c.start(); expect(stop).toHaveBeenCalled(); expect(s.finish).not.toHaveBeenCalled(); });
});
