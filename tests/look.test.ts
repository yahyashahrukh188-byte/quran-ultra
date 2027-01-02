import { describe, expect, it, vi } from 'vitest';
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, AppState: { addEventListener: () => {} } }));
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
vi.mock('../src/account/config', () => ({ ACCOUNT_URL: '', ACCOUNT_KEY: '', accountsOn: false }));
vi.mock('../src/account/session', () => ({ db: () => ({}) }));
vi.mock('../src/state/storage', () => ({ storage: undefined }));
import { EID, PLAIN, RAMADAN, contrast, normalise, type Look } from '../src/design/look';
import { dress } from '../src/design/live';
import { THEMES } from '../src/design/theme';
import { plan } from '../src/state/khatm';
import { best, streak } from '../src/state/insights';
/** Without the channel, which is put into older designs by itself. */
const own = (l: Look) => l.home.filter((b) => b.type !== 'channel');
describe('looks', () => {
  it('keeps the built-in looks exactly', () => { for (const l of [PLAIN, RAMADAN, EID]) { const n: string[] = []; expect(normalise(JSON.parse(JSON.stringify(l)), n)).toEqual(l); expect(n).toEqual([]); } });
  it('survives nonsense', () => { for (const x of [null, 5, 'x', [], { home: 'no' }, { home: [null, 4, { type: '__proto__' }, { type: 'constructor' }] }, { dark: { bg: 'red' }, round: 'big' }]) { const l = normalise(x); expect(l.home.some((h) => h.type === 'continue' && !h.hidden)).toBe(true); expect(l.round).toBeLessThanOrEqual(32); } });
  it('refuses colours that would hide the words', () => { const n: string[] = []; const l = normalise({ ...PLAIN, dark: { bg: '#FFFFFF', text: '#111111' }, light: { accent: '#FFFF99' } }, n); expect(l.dark).toEqual({}); expect(l.light).toEqual({}); expect(n.length).toBeGreaterThan(1); });
  it('never lets a design set the colour of the Quran, and always keeps it clear', () => { for (const l of [RAMADAN, EID, normalise({ ...PLAIN, dark: { bg: '#2A1030', quran: '#FF0000', accent: '#FF9AD5' } })]) for (const id of ['midnight', 'ivory'] as const) { const t = dress(THEMES[id], l); expect(contrast(t.quran, t.bg)).toBeGreaterThan(9); expect(t.quran).not.toBe('#FF0000'); expect(contrast(t.onGold, t.gold)).toBeGreaterThan(4); } });
  it('puts the channel under the moon in older designs, and keeps it hidden when it was hidden', () => { const at = (home: object[]) => normalise({ home }).home.filter((b) => !b.hidden).map((b) => b.type).join(); expect(at([{ type: 'greeting' }, { type: 'moon', id: 'm' }, { type: 'continue' }])).toBe('greeting,moon,channel,continue'); expect(at([{ type: 'greeting' }, { type: 'continue' }])).toBe('greeting,channel,continue'); expect(at([{ type: 'greeting' }, { type: 'channel', hidden: true }, { type: 'continue' }])).toBe('greeting,continue'); });
  it('does not let Quran text be typed into a design', () => { const n: string[] = []; const l = normalise({ ...PLAIN, home: [{ type: 'words', id: 'a', title: 'ٱلۡحَمۡدُ لِلَّهِ' }] }, n); expect(own(l)[0].title).toBeUndefined(); expect(n.join()).toContain('Quran text'); });
  it('allows only links inside the app, and only plain drawings', () => { const l = normalise({ home: [{ type: 'card', id: 'c', title: 'Hi', to: 'https://evil.example' }, { type: 'art', id: 'd', path: 'M0 0"/><script>' }, { type: 'art', id: 'e', path: 'M0 0L9 9Z' }] }); expect(own(l)[0].to).toBeUndefined(); expect(own(l)[1].path).toBeUndefined(); expect(own(l)[2].path).toBe('M0 0L9 9Z'); });
});
describe('plans and progress', () => {
  it('spreads the Quran over the days, and catches up', () => { const a = plan('2027-01-01', 30, {}, '2027-01-01'); expect(a.goal).toBe(21); const p = plan('2027-01-01', 30, { '2026-12-01': [1, 2], '2027-01-01': [1, 2, 3], '2027-01-03': [4] }, '2027-01-03'); expect(p).toMatchObject({ read: 4, todayDone: 1, dayNo: 3, left: 28, next: 5 }); expect(p.goal).toBe(Math.ceil(601 / 28)); expect(plan('2027-01-01', 7, {}, '2027-03-01').left).toBe(1); });
  it('counts days in a row', () => { const s = new Set(['2026-12-28', '2026-12-29', '2026-12-31']); expect(streak((d) => s.has(d), '2026-12-30')).toBe(2); expect(streak((d) => s.has(d), '2027-01-05')).toBe(0); expect(best([...s])).toBe(2); });
});
