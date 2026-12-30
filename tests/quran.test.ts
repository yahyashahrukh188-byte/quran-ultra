import { describe, expect, it } from 'vitest';
import * as q from '../src/data/quran';
import layout from '../assets/data/layout.json';
import { rootEntry, rootOf, allRoots } from '../src/data/roots';
import { tajweedSpans } from '../src/data/tajweed';
import { DAILY, TOPICS } from '../src/data/topics';
import hilali from '../assets/data/tr-hilali.json'; import sahih from '../assets/data/tr-sahih.json';

describe('Quran text', () => {
  it('has 114 surahs and 6,236 ayahs in the Kufan count', () => {
    expect(q.SURAHS).toHaveLength(114); expect(q.AYAHS).toHaveLength(6236); expect(q.SURAHS.reduce((n, s) => n + s.count, 0)).toBe(6236); q.SURAHS.forEach((s, i) => expect(s.first).toBe(i ? q.SURAHS[i - 1].first + q.SURAHS[i - 1].count : 0));
    expect([q.SURAHS[1].count, q.SURAHS[17].count, q.SURAHS[113].count]).toEqual([286, 110, 6]);
  });
  it('contains only Arabic script and signs', () => { for (const a of q.AYAHS) expect(a).toMatch(/^[\u0600-\u06FF\u0750-\u077F\u0870-\u08FF\u00a0 ]+$/); });
  it('agrees with the published word index, ayah by ayah', () => { for (let i = 0; i < 6236; i++) expect(q.wordsOf(i).length).toBe(q.wordCount(i)); });
  it('has fifteen sajdahs', () => expect(q.SAJDAH.size).toBe(15));
  it('gives every surah but at-Tawbah and al-Fatihah a basmalah heading', () => expect(q.SURAHS.filter((s) => !s.basmalah).map((s) => s.n)).toEqual([1, 9]));
});
describe('Mushaf layout', () => {
  it('sets fifteen lines on every page after the opening two', () => { for (let p = 3; p <= 604; p++) expect(q.pageLines(p)).toHaveLength(15); });
  it('prints every word exactly once, in order', () => {
    let n = 0; let ay = 0, w = -1;
    for (let p = 1; p <= 604; p++) for (const l of q.pageLines(p)) if (l.kind === 'text') for (const x of l.words) { n++; if (x.ayah !== ay) { expect(x.ayah).toBe(ay + 1); expect(w).toBe(q.wordCount(ay) - 1); ay = x.ayah; w = -1; } expect(x.word).toBe(++w); }
    expect(n).toBe(layout.wordStarts[6236]); expect(ay).toBe(6235);
  });
  it('knows well-known places', () => {
    const at = (k: string) => q.indexOfKey(k)!; expect(q.pageOf(at('2:255'))).toBe(42); expect(q.pageOf(at('18:1'))).toBe(293); expect(q.pageOf(at('36:1'))).toBe(440); expect(q.pageOf(at('67:1'))).toBe(562); expect(q.pageOf(at('114:6'))).toBe(604);
    expect(q.keyOf(q.JUZ[1])).toBe('2:142'); expect(q.keyOf(q.JUZ[29])).toBe('78:1'); expect(q.JUZ).toHaveLength(30); expect(q.HIZB).toHaveLength(60); expect(q.juzOf(at('2:142'))).toBe(2);
  });
  it('lands on the page asked for', () => { for (let p = 1; p <= 604; p++) expect(Math.abs(q.pageOf(q.firstAyahOfPage(p)) - p)).toBeLessThanOrEqual(1); });
});
describe('References', () => {
  it.each([['2:255', '2:255'], ['18 10', '18:10'], ['page 50', q.keyOf(q.firstAyahOfPage(50))], ['juz 30', '78:1'], ['al kahf 10', '18:10'], ['36', '36:1'], ['ya sin 5', '36:5']])('reads %s', (a, b) => expect(q.keyOf(q.parseReference(a)!.ayah)).toBe(b));
  it.each(['2:287', '115:1', 'juz 31', 'page 605', '0:1'])('rejects %s', (a) => expect(q.parseReference(a)).toBeNull());
  it.each([['kahf', 18], ['yasin', 36], ['baqara', 2], ['ikhlas', 112], ['mulk', 67], ['the cow', 2], ['rahman', 55], ['يس', 36], ['الكهف', 18], ['yusuf', 12], ['nisa', 4], ['taha', 20], ['Al Imran', 3], ['ad-duha', 93], ['tariq', 86]])('finds surah %s', (a, n) => expect(q.matchSurahs(a)[0]?.n).toBe(n));
});
describe('Companion data', () => {
  it('has a translation for every ayah, with punctuation intact', () => { for (const t of [hilali, sahih]) { expect(t).toHaveLength(6236); expect(t.every((x) => x.trim().length > 0)).toBe(true); } expect(hilali[7]).toMatch(/meanings\]\.$/); });
  it('places roots on the right words', () => { const i = q.indexOfKey('1:1')!; expect(rootOf(i, 2)).toBe('رحم'); expect(rootOf(i, 3)).toBe('رحم'); expect(rootEntry('رحم')!.count).toBe(339); expect(allRoots().length).toBeGreaterThan(1600); });
  it('keeps tajweed marks inside their ayah and in order', () => { for (let i = 0; i < 6236; i++) { let end = 0; for (const [a, b, r] of tajweedSpans(i)) { expect(a).toBeGreaterThanOrEqual(end); expect(b).toBeGreaterThan(a); expect(b).toBeLessThanOrEqual(q.AYAHS[i].length); expect(r).toBeLessThan(9); end = b; } } });
  it('uses real references for topics and daily ayahs', () => { for (const r of [...TOPICS.flatMap((t) => t.refs), ...DAILY]) expect(q.indexOfKey(r), r).not.toBeNull(); });
  const about: Record<string, RegExp> = { patience: /patien|persever/i, gratitude: /thank|grateful|favou?r|gave you|hearing/i, parents: /parent|mother|mercy/i, prayer: /salat|prayer|genuflect/i, justice: /just|equity|equal|balance|weight/i, charity: /spend|charit|sadaqa|alms|al-birr|wealth|lend|feed|give/i, dua: /lord|none has the right/i };
  it.each(Object.entries(about))('topic %s matches its ayahs', (id, re) => { for (const r of TOPICS.find((t) => t.id === id)!.refs) { const i = q.indexOfKey(r)!; expect(`${hilali[i]} ${sahih[i]}`, r).toMatch(re); } });
});
