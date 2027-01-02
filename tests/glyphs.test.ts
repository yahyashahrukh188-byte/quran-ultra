import { describe, expect, it } from 'vitest';
import g from '../assets/data/glyphs.json';
import { AYAH_COUNT, pageOf, wordCount } from '../src/data/quran';
describe('King Fahd page script', () => {
  it('has one picture for every word, and one for the end of every ayah', () => {
    let two = 0; for (let a = 0; a < AYAH_COUNT; a++) { const t = g.w[a].split(' '); expect(t.length).toBe(wordCount(a) + 1); expect([...t[t.length - 1]].length).toBe(1); two += t.filter((x) => !x).length; }
    expect(two).toBe(4); // places the mushaf draws two words as one
  });
  it('uses each picture of a page once, in order', () => {
    let page = 0, last = 0, turns = 0; for (let a = 0; a < AYAH_COUNT; a++) { if (pageOf(a) !== page) { page = pageOf(a); last = 0; } for (const c of g.w[a].replace(/ /g, '')) { const n = c.codePointAt(0)!; if (n <= last) turns++; expect(n).toBeGreaterThan(last); last = n; } } expect(turns).toBe(0);
  });
});
