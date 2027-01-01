import { describe, expect, it } from 'vitest';
import { indexOfKey } from '../src/data/quran';
import { sense } from '../src/recite/judge';
import { follow } from '../src/recite/follow';
import { Finder, Track } from '../src/recite/track';
import { POLICY, type ReciteEvent } from '../src/recite/types';

const e = (error: string, want: string, said: string, state: 'confirmed' | 'uncertain' = 'confirmed') => sense({ state, error, want, said });
describe('what counts as a mistake', () => {
  it('counts a near twin of the word as the wrong word', () => { expect(e('consonant_other', 'تaعلaمūن', 'يaعلaمūن')).toBe('changed_word'); expect(e('long_vowel', 'ظāلiمūن', 'ظāلiمīن')).toBe('changed_word'); expect(e('madd_natural', 'وaءiذā', 'ءiذa')).toBe('changed_word'); });
  it('does not blame a quiet hamza at the edge of a word', () => { expect(e('consonant_other', 'ءaلaذīنa', 'aلaذīنa')).toBeNull(); expect(e('consonant_other', 'نaبiء', 'نaبi')).toBeNull(); expect(e('wrong_word', 'ءaلaذīنa', 'aلaذīنa')).toBeNull(); });
  it('keeps the way a letter is said apart from the word', () => { expect(e('consonant_sad_sin', 'صiʀāطa', 'سiʀāطa')).toBe('consonant_sad_sin'); expect(e('ghunna', 'ءiنa', 'ءiنa')).toBe('ghunna'); });
  it('hides letters when they are not asked for, but never a changed word', () => {
    const a = indexOfKey('83:2')!; const t = new Track(a, a); t.notes = false; t.on({ kind: 'at', ayah: a, word: 3, confidence: 1 });
    const say = (id: string, error: string, want: string, said: string): ReciteEvent => ({ kind: 'check', id, state: 'confirmed', error, confidence: 0.98, want, said, ayah: a, word: 2 });
    expect(t.on(say('1', 'madd_natural', 'كتāلū', 'كتāلū'))).toBeNull(); expect(t.slips).toHaveLength(0); expect(t.on(say('2', 'consonant_other', 'كتāلū', 'كبāلū'))?.sure).toBe(true); expect(t.wrong).toEqual([a]);
  });
});

describe('a word out of its place', () => {
  const a = indexOfKey('83:2')!; const at = (word: number): ReciteEvent => ({ kind: 'at', ayah: a, word, confidence: 1 });
  const gap = (state: 'confirmed' | 'resolved'): ReciteEvent => ({ kind: 'check', id: 'x', state, error: 'omitted_word', confidence: 0.98, want: 'عaلa', said: '', ayah: a, word: 3 });
  it('stays marked when the checker takes it back but the word was never heard there', () => { const t = new Track(a, a); [0, 1, 2, 4].forEach((w) => t.on(at(w))); expect(t.on(gap('resolved'))?.error).toBe('moved_word'); expect(t.wrong).toEqual([a]); });
  it('clears when the reciter goes back and says it', () => { const t = new Track(a, a); [0, 1, 2, 4].forEach((w) => t.on(at(w))); t.on(gap('resolved')); t.on(at(3)); expect(t.slips).toHaveLength(0); const u = new Track(a, a); [0, 1, 2, 4].forEach((w) => u.on(at(w))); u.on(gap('confirmed')); [3, 4].forEach((w) => u.on(at(w))); u.on(gap('resolved')); expect(u.slips).toHaveLength(0); });
  it('keeps a certain mistake when a doubtful report about the same word follows', () => { const t = new Track(a, a); [0, 1, 2, 3].forEach((w) => t.on(at(w))); const r = (id: string, state: 'confirmed' | 'uncertain', c: number): ReciteEvent => ({ kind: 'check', id, state, error: 'consonant_other', confidence: c, want: 'عaلa', said: 'غaلa', ayah: a, word: 3 }); t.on(r('1', 'confirmed', 0.95)); t.on(r('2', 'uncertain', 0.9)); expect(t.slips).toHaveLength(1); expect(t.slips[0].sure).toBe(true); });
  it('hears a lost opening letter even when the sound runs into the next word', () => { expect(e('madd_natural', 'وaءiذā', 'ءiذaكāلūهuم')).toBe('changed_word'); expect(e('madd_natural', 'سaءuʀهiقuهū', 'سaءuʀهiقuهuمصaعūدā')).toBe('madd_natural'); });
});

/** A stand-in for the listening engine: each pushed block "says" the next word of a script. */
function engine(script: string[]) {
  const made: { mode: string; from?: string; heard: number }[] = [];
  const session = (mode: string, from?: string) => {
    const fns: ((e: never) => void)[] = []; const me = { mode, from, heard: 0 }; made.push(me); let ms = 0; let closed = false;
    return { subscribe: (f: (e: never) => void) => { fns.push(f); return () => {}; }, dispose: () => { closed = true; }, end: async () => [],
      pushAudio: async (x: Float32Array) => { await Promise.resolve(); if (closed) return []; for (let i = 0; i < x.length; i += 8000) { const k = Math.round(x[i]); ms += 500; me.heard++; const w = script[k]; if (!w) continue; const [surah, ayah, word] = w.split(':').map(Number); for (const f of fns) f({ type: 'position', state: 'locked', timeMs: ms, observed: [{ word: { surah, ayah, word }, confidence: 1 }] } as never); } return []; } };
  };
  return { made, startFreeRecitation: () => session('free') as never, startMemorization: (p: { from: { surah: number; ayah: number } }) => session('known', `${p.from.surah}:${p.from.ayah}`) as never };
}
function store() { let all: number[] = []; return { get ms() { return all.length / 16; }, add: (x: Float32Array) => { all = all.concat([...x]); }, cut: (a: number, b: number) => Float32Array.from(all.slice(a * 16, b * 16)) }; }
async function run(script: string[], o: { find?: boolean; span?: [number, number] } = {}) {
  const t = engine(script); const got: ReciteEvent[] = []; const finder = new Finder(); const f = follow(t, { ...o, policy: POLICY, store: store(), tell: (x) => { got.push(x); finder.on(x); } });
  for (let i = 0; i < script.length; i++) { await f.push(new Float32Array(8000).fill(i), 16000); await new Promise((r) => setTimeout(r, 0)); } await f.end(); return { made: t.made, got, finder };
}
const words = (s: number, a: number, n: number) => Array.from({ length: n }, (_, i) => `${s}:${a}:${i + 1}`);
describe('finding the place, then checking it properly', () => {
  it('goes over what was said again once the place is known', async () => {
    const r = await run([...words(67, 2, 6), ...words(67, 3, 5)]); expect(r.made.map((m) => m.mode)).toEqual(['free', 'known']); expect(r.made[1].from).toBe('67:1'); expect(r.made[1].heard).toBe(11);
    expect(r.finder.past).toHaveLength(0); expect(r.finder.track!.from).toBe(indexOfKey('67:2')); expect(r.finder.track!.here).toEqual({ ayah: indexOfKey('67:3'), word: 4 });
  });
  it('looks again when the reading moves to another surah', async () => {
    const r = await run([...words(67, 2, 6), ...words(36, 3, 3), ...words(36, 4, 3), ...words(36, 5, 3)]); expect(r.made.map((m) => m.mode)).toEqual(['free', 'known', 'free', 'known']); expect(r.finder.past).toHaveLength(1); expect(r.finder.past[0].from).toBe(indexOfKey('67:2')); expect(r.finder.track!.from).toBe(indexOfKey('36:3'));
  });
  it('only looks when asked to find an ayah, and never looks when the passage was chosen', async () => {
    expect((await run(words(67, 2, 6), { find: true })).made.map((m) => m.mode)).toEqual(['free']); const a = indexOfKey('67:2')!; expect((await run(words(67, 2, 6), { span: [a, a] })).made.map((m) => m.mode)).toEqual(['known']);
  });
});
