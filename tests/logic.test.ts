import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/files', () => ({ getJSON: async () => null, setJSON: async () => {}, remove: async () => {} }));
import { SURAHS, indexOfKey, keyOf } from '../src/data/quran';
import { searchMeaning, searchText, relatedAyahs } from '../src/data/search';
import { cleanSegments, htmlBlocks, absolute } from '../src/data/quranCom';
import { wordAt, withRepeats, wordRangeAt, type Track } from '../src/audio/queue';
import { addDays, divide, newPortion, review } from '../src/hifz/schedule';
import { hijri, nextPrayer, qibla, timesFor } from '../src/worship/prayer';
import { verify, isQuran } from '../src/ai/verify';
import { StreamParser } from '../src/ai/claude';
import { runTool } from '../src/ai/tools';
vi.mock('expo/fetch', () => ({ fetch: vi.fn() }));
const keys = (h: { ayah: number }[]) => h.map((x) => keyOf(x.ayah));

describe('search', () => {
  it('finds Arabic without marks, in everyday spelling', () => { expect(keys(searchText('الصراط المستقيم', ['hilali']))).toContain('1:6'); expect(searchText('رحمة', ['hilali']).length).toBeGreaterThan(50); expect(keys(searchText('قل هو الله احد', ['hilali']))).toEqual(['112:1']); });
  it('finds English words', () => { expect(keys(searchText('straight way', ['hilali']))).toContain('1:6'); expect(searchText('zzzz', ['hilali'])).toEqual([]); });
  it.each([['kindness to parents', ['17:23', '31:14', '46:15', '29:8', '4:36', '2:83', '17:24']], ['patience in hardship', ['2:155', '2:177', '2:153', '3:200', '31:17', '3:186', '2:214', '90:17']], ['forgiveness of sins', ['39:53', '3:135', '4:110', '3:31', '40:3', '4:48', '4:116', '3:193', '3:16', '61:12', '66:8', '40:7', '12:97', '9:102', '53:32']], ['creation of the heavens and the earth', ['3:190', '2:164', '40:57', '7:54', '10:3', '14:19', '30:22', '29:44', '45:3']], ['fasting', ['2:183', '2:184', '2:185', '2:187']]])('meaning search: %s', (query, any) => { const top = keys(searchMeaning(query, 12)); expect(top.filter((k) => any.includes(k)).length, top.join(' ')).toBeGreaterThanOrEqual(2); });
  it('relates ayahs', () => { const r = keys(relatedAyahs(indexOfKey('2:255')!, 12)); expect(r.length).toBe(12); });
});
describe('audio', () => {
  it('keeps only sound timings', () => { expect(cleanSegments([[0, 1, 60, 610], [1, 2, 620, 1310]], 4)).toEqual([[0, 1, 60, 610], [1, 2, 620, 1310]]); expect(cleanSegments([[3, 100, 200]], 4)).toEqual([[2, 3, 100, 200]]); expect(cleanSegments([[0, 9, 0, 5], [1, 2, 9, 3], 'x', null], 4)).toEqual([]); });
  it('follows words and holds through silence', () => { const s: [number, number, number, number][] = [[0, 1, 60, 610], [1, 2, 620, 1310], [2, 4, 1320, 2450]]; expect(wordAt(s, 0)).toBe(-1); expect(wordAt(s, 615)).toBe(0); expect(wordRangeAt(s, 2000)).toEqual([2, 4]); expect(wordRangeAt([], 50)).toBeNull(); });
  it('lays out repeats', () => { const t = (ayah: number | null): Track => ({ ayah, surah: 1, reciter: 'x', uri: '', segments: [] }); expect(withRepeats([t(0), t(1)], 2, 2).map((x) => x.ayah)).toEqual([0, 0, 1, 1, 0, 0, 1, 1]); expect(withRepeats([t(null), t(1)], 3, 1).map((x) => x.ayah)).toEqual([null, 1, 1, 1]); });
  it('completes audio addresses', () => { expect(absolute('Alafasy/mp3/001001.mp3')).toBe('https://verses.quran.com/Alafasy/mp3/001001.mp3'); expect(absolute('//mirrors.quranicaudio.com/a.mp3')).toBe('https://mirrors.quranicaudio.com/a.mp3'); });
  it('reads tafsir markup', () => expect(htmlBlocks('<h2>Title</h2><p>One &amp; <b>two</b></p>')).toEqual([{ kind: 'h', text: 'Title' }, { kind: 'p', text: 'One & two' }]));
});
describe('memorisation', () => {
  it('spaces reviews out, and brings forgotten portions back tomorrow', () => { let p = newPortion(0, 6, '2027-01-01', 0); const gaps: number[] = []; let day = '2027-01-01'; for (let i = 0; i < 6; i++) { p = review(p, 'fluent', day); gaps.push(p.interval); day = p.due; } expect(gaps.slice(0, 2)).toEqual([1, 3]); for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1]); const f = review(p, 'forgot', day, [2]); expect(f.due).toBe(addDays(day, 1)); expect(f.weak).toEqual({ 2: 1 }); expect(review(f, 'fluent', f.due).weak).toEqual({}); });
  it('divides without gaps or overlaps', () => { const s = SURAHS[17]; const parts = divide(s.first, s.first + s.count - 1, () => 14, 60); expect(parts[0][0]).toBe(s.first); expect(parts[parts.length - 1][1]).toBe(s.first + 109); for (let i = 1; i < parts.length; i++) expect(parts[i][0]).toBe(parts[i - 1][1] + 1); });
  it('crosses months and years', () => expect(addDays('2026-12-31', 1)).toBe('2027-01-01'));
});
describe('worship', () => {
  const makkah = { method: 'UmmAlQura', hanafiAsr: false, adjust: {}, place: { lat: 21.4225, lng: 39.8262, name: 'Makkah' } };
  it('orders the day and follows Umm al-Qura for Isha', () => { const t = timesFor(new Date(2026, 11, 30), makkah)!; const o = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map(Number); expect([...o].sort((a, b) => a - b)).toEqual(o); expect((Number(t.isha) - Number(t.maghrib)) / 60000).toBeCloseTo(90, 0); const utc = (d: Date) => d.getUTCHours() + d.getUTCMinutes() / 60; expect(utc(t.dhuhr)).toBeGreaterThan(9.2); expect(utc(t.dhuhr)).toBeLessThan(9.6); });
  it('rolls over to tomorrow after Isha', () => { const t = timesFor(new Date(2026, 11, 30, 12), makkah)!; expect(nextPrayer(new Date(Number(t.isha) + 60000), makkah)!.id).toBe('fajr'); });
  it('uses the later Asr for Hanafi and minute adjustments', () => { const d = new Date(2026, 11, 30); const a = timesFor(d, makkah)!; const b = timesFor(d, { ...makkah, hanafiAsr: true, adjust: { fajr: 3 } })!; expect(b.asr > a.asr).toBe(true); expect((Number(b.fajr) - Number(a.fajr)) / 60000).toBe(3); });
  it('points to Makkah', () => { expect(qibla(51.5074, -0.1278)).toBeCloseTo(119, 0); expect(qibla(24.7136, 46.6753)).toBeCloseTo(243.8, 0); });
  it('dates Ramadan', () => { expect(hijri(new Date(2026, 1, 18))).toMatchObject({ year: 1447, month: 9, day: 1 }); expect(hijri(new Date(2026, 1, 18), 1).day).toBe(2); });
});
describe('AI safeguards', () => {
  it('fills references from the app and drops ones that do not exist', () => { const p = verify('Look here.\n[[2:255]]\nand [[2:999]] and [[103:1-3]]'); expect(p.filter((x) => x.kind === 'ayah')).toEqual([{ kind: 'ayah', ayah: 261 }, { kind: 'ayah', ayah: indexOfKey('103:1'), to: indexOfKey('103:3') }]); });
  it('recognises real passages in either spelling', () => { expect(isQuran('إن مع العسر يسرا')).toBe(true); expect(isQuran('الحمد لله رب العالمين الرحمن الرحيم')).toBe(true); });
  it('withholds Arabic passages that are not in the Quran', () => { const p = verify('It says: يا أيها الناس اشتروا السيارات الجديدة كل يوم. Then more.'); expect(p.some((x) => x.kind === 'withheld')).toBe(true); expect(p.some((x) => x.kind === 'text' && x.text.includes('السيارات'))).toBe(false); });
  it('leaves short terms alone', () => expect(verify('The word تقوى comes from و ق ي.')).toHaveLength(1));
  it('rebuilds streamed blocks, even when split mid-line', () => { let text = ''; const p = new StreamParser((t) => { text += t; }); const ev = [{ type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } }, { type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: 'sig' } }, { type: 'content_block_stop', index: 0 }, { type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'Peace' } }, { type: 'content_block_stop', index: 1 }, { type: 'content_block_start', index: 2, content_block: { type: 'tool_use', id: 't', name: 'get_ayahs', input: {} } }, { type: 'content_block_delta', index: 2, delta: { type: 'input_json_delta', partial_json: '{"surah":1,' } }, { type: 'content_block_delta', index: 2, delta: { type: 'input_json_delta', partial_json: '"from":1,"to":2}' } }, { type: 'content_block_stop', index: 2 }, { type: 'message_delta', index: 0, delta: { stop_reason: 'tool_use' } }].map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join(''); for (let i = 0; i < ev.length; i += 7) p.push(ev.slice(i, i + 7)); expect(text).toBe('Peace'); expect(p.stop).toBe('tool_use'); expect(p.blocks[0].signature).toBe('sig'); expect(p.blocks[2].input).toEqual({ surah: 1, from: 1, to: 2 }); });
  it('looks things up in the app’s own data', async () => { const src: unknown[] = []; const out = await runTool('get_ayahs', { surah: 112, from: 1, to: 99 }, (s) => src.push(s)); expect(out).toContain('112:4'); expect(out).not.toContain('113:1'); expect(src).toHaveLength(1); expect(await runTool('get_ayahs', { surah: 200, from: 1, to: 2 }, () => {})).toMatch(/does not exist/); expect(await runTool('get_root', { root: 'رحم' }, () => {})).toContain('339'); });
});
