import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/state/storage', () => { const m = new Map<string, string>(); return { storage: { getItem: (k: string) => { const v = m.get(k); return v ? JSON.parse(v) : null; }, setItem: (k: string, v: unknown) => { m.set(k, JSON.stringify(v)); }, removeItem: (k: string) => { m.delete(k); } } }; });
import { indexOfKey, wordCount } from '../src/data/quran';
import { similar } from '../src/data/similar';
import { accuracy, byAyah, mistakes } from '../src/hifz/mistakes';
import { newTape } from '../src/recite/tape';
import { Finder, Track } from '../src/recite/track';
import type { ReciteEvent } from '../src/recite/types';
import { takeOf, type Take } from '../src/state/hifz';
const a = (k: string) => indexOfKey(k)!; const at = (k: string, word: number, ms = 0): ReciteEvent => ({ kind: 'at', ayah: a(k), word, confidence: 1, ms }); const bad = (k: string, word: number, error = 'wrong_word', id = k + word): ReciteEvent => ({ kind: 'check', id, state: 'confirmed', error, confidence: 1, ayah: a(k), word });
describe('going back over a mistake', () => {
  const t = () => { const x = new Track(a('36:1'), a('36:5')); x.strict = true; return x; };
  it('puts a skipped ayah right once all of it is said', () => { const x = t(); for (const e of [at('36:3', 2), at('36:5', 0), at('36:5', 1), bad('36:4', 0, 'skipped_passage'), at('36:5', 2)]) x.on(e); expect(x.wrong).toEqual([a('36:4')]); expect(x.front).toBe(x.offset[a('36:4')] - 1); x.on(at('36:4', 0)); x.on(at('36:4', 1)); expect(x.gate).not.toBeNull(); x.on(at('36:4', 2)); expect(x.gate).toBeNull(); expect(x.wrong).toEqual([]); expect(x.slips[0].fixed).toBe(true); expect(x.right).toBe(1); });
  it('puts one word right', () => { const x = t(); x.on(at('36:2', 0)); x.on(at('36:2', 1)); x.on(at('36:3', 0)); x.on(bad('36:2', 1)); expect(x.gate?.word).toBe(1); x.on(at('36:2', 0)); expect(x.gate).not.toBeNull(); x.on(at('36:2', 1)); expect(x.gate).toBeNull(); });
  it('does not take reading on for a correction', () => { const x = t(); x.on(at('36:3', 0)); x.on(bad('36:2', 1)); x.on(at('36:3', 1)); x.on(at('36:4', 0)); expect(x.wrong).toEqual([a('36:2')]); });
  it('moves on when asked', () => { const x = t(); x.on(at('36:3', 0)); x.on(bad('36:2', 1)); x.leave(); expect(x.gate).toBeNull(); expect(x.front).toBe(x.far); expect(x.wrong.length).toBe(1); });
});
describe('starting anywhere', () => {
  const maybe = (k: string): ReciteEvent => ({ kind: 'maybe', places: [{ ayah: a(k), word: 0, confidence: 0.8 }] });
  it('begins where the reciter began, not where it was sure', () => { const f = new Finder(); f.on(maybe('36:3')); expect(f.on(at('36:4', 1)).moved).toBe(true); expect(f.track?.from).toBe(a('36:3')); });
  it('follows into the next surah and keeps the first', () => { const f = new Finder(); for (let w = 0; w < wordCount(a('112:4')); w++) f.on(at('112:4', w)); f.on(at('113:1', 0)); expect(f.track?.from).toBe(a('112:4')); f.on(at('113:1', 1)); expect(f.track?.from).toBe(a('113:1')); expect(f.past.length).toBe(1); });
  it('does not take the Basmalah for Al-Fatihah', () => { const f = new Finder(); f.on(at('1:1', 0)); f.on(at('1:1', 3)); expect(f.track).toBeNull(); f.on(at('112:1', 0)); expect(f.track?.from).toBe(a('112:1')); const g = new Finder(); g.on(at('1:1', 0)); g.on(at('1:2', 0)); expect(g.track?.from).toBe(0); });
});
describe('remembering mistakes', () => {
  const take = (when: number, slips: Take['slips'], words = 9): Take => ({ id: `${when}`, at: when, from: a('36:1'), to: a('36:5'), words, slips }); const s = { ayah: a('36:3'), word: 1, kind: 'wrong_word' };
  it('counts them, and forgets one said right three times', () => { const m = mistakes([take(2, [s]), take(1, [s])]); expect(m).toMatchObject([{ ayah: a('36:3'), word: 1, times: 2, since: 0 }]); expect(mistakes([take(1, [s]), take(2, []), take(3, [])])[0].since).toBe(2); expect(mistakes([take(1, [s]), take(2, []), take(3, []), take(4, [])])).toEqual([]); });
  it('only counts a word as right if it was reached', () => expect(mistakes([take(1, [s]), take(2, [], 3), take(3, [], 3), take(4, [], 3)])[0].since).toBe(0));
  it('spreads a skipped ayah over its words, and ignores pronunciation', () => { expect(byAyah(mistakes([take(1, [{ ayah: a('36:4'), word: 0, kind: 'skipped_passage', words: 3 }, { ayah: a('36:1'), word: 0, kind: 'ghunna' }])]))).toMatchObject([{ ayah: a('36:4'), words: [{}, {}, {}] }]); });
  it('measures words said right', () => { expect(accuracy(take(1, [s], 10))).toBeCloseTo(0.9); expect(accuracy(take(1, [{ ...s, fixed: true }], 10))).toBe(1); });
  it('keeps what was put right apart', () => { const t = new Track(a('36:1'), a('36:5')); t.on(at('36:3', 0)); t.on(bad('36:2', 1)); t.on(at('36:2', 1)); expect(takeOf(t, 1000).slips[0].fixed).toBe(true); });
});
describe('similar ayahs', () => {
  it('finds the ones memorisers mix up', () => { expect(similar(a('2:48'))[0].ayah).toBe(a('2:123')); expect(similar(a('23:83')).map((x) => x.ayah)).toContain(a('27:68')); expect(similar(a('2:5'))[0].ayah).toBe(a('31:5')); });
});
describe('hearing yourself', () => { it('keeps the sound in order and cuts from it', () => { const t = newTape(); t.add(new Float32Array(1600).fill(0.5), 0); t.add(new Float32Array(1600).fill(-0.5), 100); expect(Math.round(t.ms)).toBe(200); const c = t.cut(50, 150); expect(c.length).toBe(1600); expect(c[0]).toBeCloseTo(0.5, 2); expect(c[1599]).toBeCloseTo(-0.5, 2); }); });
