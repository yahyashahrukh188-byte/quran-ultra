import { describe, expect, it } from 'vitest';
import { indexOfKey } from '../src/data/quran';
import { newPortion } from '../src/hifz/schedule';
import { flows, unbroken, type Clip } from '../src/audio/queue';
import { RECITERS } from '../src/audio/reciters';
import { readingHabits, sat, upNext, type Known, type Sat } from '../src/home/upnext';
const a = (k: string) => indexOfKey(k)!; const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime(); const read = (k: string, d: number, h: number): Sat => ({ s: Number(k.split(':')[0]), a: a(k), from: at(d, h), at: at(d, h) + 300000 });
const k = (x: Partial<Known> = {}): Known => ({ now: new Date(2026, 11, 29, 21), reads: [], lastRead: null, heard: [], playing: false, due: [], mistakes: [], pagesLeft: null, readToday: true, run: 0, learn: true, ...x });
describe('what is next', () => {
  it('says nothing about someone new', () => expect(upNext(k())).toEqual([]));
  it('notices what is read each night, and stops once it is read', () => { const reads = [25, 26, 27].map((d) => read('67:20', d, 21)); expect(upNext(k({ reads }))[0]).toMatchObject({ id: 'habit', title: 'Read Al-Mulk', why: 'You often read it at night' }); expect(upNext(k({ reads: [...reads, read('67:30', 29, 20)] })).some((n) => n.id === 'habit')).toBe(false); });
  it('puts the lesson due and the hardest words forward', () => { const due = [newPortion(a('67:1'), a('67:5'), '2026-12-29')]; const r = upNext(k({ due, mistakes: [{ ayah: a('67:3'), word: 1, times: 3, last: 0, since: 0, kind: 'wrong_word' }] })); expect(r.map((n) => n.id)).toEqual(['due', 'mistakes']); });
  it('carries on a recitation that was left, in the same voice', () => { const heard = [{ reciter: 'dussary', surah: 12, ayah: a('12:40'), at: at(29, 9) }]; expect(upNext(k({ heard }))[0]).toMatchObject({ why: 'You stopped at ayah 40 of 111', play: { reciter: 'dussary', ayah: a('12:40') } }); expect(upNext(k({ heard, playing: true }))).toEqual([]); expect(upNext(k({ heard: [{ ...heard[0], ayah: a('12:111') }] }))).toEqual([]); });
  it('remembers a surah left half way', () => expect(upNext(k({ lastRead: a('2:3'), reads: [read('18:50', 27, 10), read('2:3', 29, 10)] }))[0]).toMatchObject({ title: 'Finish Al-Kahf', to: `/read?ayah=${a('18:50')}` }));
  it('mentions Al-Kahf on Friday only', () => { expect(upNext(k({ now: new Date(2027, 0, 1, 10) }))[0].id).toBe('friday'); expect(upNext(k({ now: new Date(2027, 0, 2, 10) }))).toEqual([]); });
  it('uses no habits when remembering is off', () => expect(upNext(k({ learn: false, heard: [{ reciter: 'x', surah: 12, ayah: a('12:40'), at: at(29, 9) }], reads: [25, 26, 27].map((d) => read('67:20', d, 21)) }))).toEqual([]));
  it('keeps one sitting as one, and drops a glance', () => { let l: Sat[] = []; l = sat(l, a('2:1'), 0); l = sat(l, a('2:9'), 60000); expect(l).toEqual([{ s: 2, a: a('2:9'), from: 0, at: 60000 }]); l = sat(l, a('3:1'), 61000); l = sat(l, a('4:1'), 62000); expect(l.map((x) => x.s)).toEqual([2, 4]); });
  it('says it in words', () => expect(readingHabits([24, 25, 26, 27, 28, 29].map((d) => read('67:20', d, 21)), new Date(2026, 11, 29, 23))).toEqual(['Often reads Al-Mulk', 'Usually reads at night']));
});
describe('recitation without joins', () => {
  // Real timings: Saad al-Ghamdi, Al-Mulk. They have holes between ayahs, and other recordings overlap a little.
  const rows = [[null, 105, 5440], [1, 5929, 14420], [2, 14729, 26050], [3, 26345, 42390], [4, 42300, 53060]] as const; const clips: Clip[] = unbroken(rows.map(([n, from, to]) => ({ ayah: n === null ? null : a('67:1') + n - 1, surah: 67, reciter: 'x', uri: 'u', segments: [], from, to })));
  it('runs straight through the recording', () => { clips.slice(1).forEach((c, i) => { expect(flows(clips[i], c)).toBe(true); expect(clips[i].to).toBe(c.from); }); });
  it('still jumps for a repeat', () => expect(flows(clips[2], clips[2])).toBe(false));
  it('has an unbroken recording for every voice', () => { for (const r of RECITERS) expect(!!(r.whole || r.mq), r.id).toBe(true); });
});
