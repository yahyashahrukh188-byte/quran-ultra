import { beforeEach, describe, expect, it, vi } from 'vitest';
const pushed: string[] = [];
vi.mock('expo-router', () => ({ router: { push: (p: string) => pushed.push(p) } })); vi.mock('expo/fetch', () => ({ fetch: vi.fn() }));
vi.mock('../src/data/files', () => ({ getJSON: async () => null, setJSON: async () => {}, remove: async () => {} }));
vi.mock('../src/state/storage', () => { const m = new Map<string, string>(); return { storage: { getItem: (k: string) => { const v = m.get(k); return v ? JSON.parse(v) : null; }, setItem: (k: string, v: unknown) => { m.set(k, JSON.stringify(v)); }, removeItem: (k: string) => { m.delete(k); } } }; });
vi.mock('../src/audio/player', () => ({ likeReciter: vi.fn(), usePlayer: { getState: () => ({ surah: 1, reciter: 'alafasy', error: null }) }, play: vi.fn(async () => {}), pause: vi.fn(), resume: vi.fn(), next: vi.fn(), previous: vi.fn(), stop: vi.fn(), sleepIn: vi.fn(), setRate: vi.fn(), setGap: vi.fn(), changeReciter: vi.fn() }));
import { play, setGap, setRate } from '../src/audio/player';
import { ACTION_TOOLS, runAction, understand } from '../src/ai/actions';
import { searchReciters } from '../src/audio/catalogue';
import { useSettings, defaults } from '../src/state/settings';
import { useLibrary } from '../src/state/library';
import { useHifz } from '../src/state/hifz';
const run = async (t: string) => { const w = understand(t); if (!w) throw new Error(`not understood: ${t}`); return runAction(w.name, w.input); };
beforeEach(() => { useSettings.setState(defaults); pushed.length = 0; });
describe('requests understood without AI', () => {
  it.each(['make it light mode', 'Make it light mode', 'light mode', 'can you switch to light mode please', 'turn on light theme', 'الوضع الفاتح'])('light: %s', async (t) => { useSettings.setState({ theme: 'midnight' }); const d = await run(t.replace(' please', '')); expect(useSettings.getState().theme).toBe('ivory'); expect(d.undo).toEqual({ theme: 'midnight' }); });
  it.each(['dark mode', 'make it dark', 'go back to dark mode', 'الوضع الداكن'])('dark: %s', async (t) => { useSettings.setState({ theme: 'ivory' }); await run(t); expect(useSettings.getState().theme).toBe('midnight'); });
  it('plays, opens, names and more', async () => {
    await run('Play Al-Mulk by Minshawi'); expect(play).toHaveBeenLastCalledWith(5241, { reciter: 'minshawi' }); await run('open 2:255'); expect(pushed.pop()).toBe('/read?ayah=261'); await run('go to page 50'); expect(pushed.pop()).toMatch(/read\?ayah=\d+/); await run('open settings'); expect(pushed.pop()).toBe('/settings'); await run('show me my bookmarks'); expect(pushed.pop()).toBe('/saved');
    await run('call me Yahya'); expect(useSettings.getState().name).toBe('Yahya'); await run('turn on tajweed'); expect(useSettings.getState().tajweed).toBe(true); await run('make the text bigger'); expect(useSettings.getState().arabicSize).toBe(40); await run('speed 1.5'); expect(setRate).toHaveBeenLastCalledWith(1.5); await run('pause after each ayah'); expect(setGap).toHaveBeenLastCalledWith(1.2);
    await run('bookmark 2:255'); expect(useLibrary.getState().bookmarks[0].ayah).toBe(261); await run('memorise Al-Kahf'); expect(useHifz.getState().plans[0].name).toBe('Al-Kahf');
  });
  it.each(['What does Ayat al-Kursi teach about Allah?', 'Which ayahs speak about light?', 'patience in hardship', 'light upon light', 'the night journey', 'what is dark mode', 'Help me revise the last three surahs', 'how do I play with children in islam'])('leaves questions alone: %s', (t) => expect(understand(t)).toBeNull());
  it('refuses what does not exist', async () => { await expect(runAction('open_screen', { place: '2:999' })).rejects.toThrow(); await expect(runAction('save_ayah', { ayah: '115:1' })).rejects.toThrow(); await expect(runAction('change_settings', {})).rejects.toThrow(); await runAction('change_settings', { arabic_size: 900 }); expect(useSettings.getState().arabicSize).toBe(48); });
  it('finds reciters however they are spelled', () => { expect(searchReciters('sudais')[0].id).toBe('sudais'); expect(searchReciters('Menshawi')[0].id).toMatch(/^minshawi/); expect(searchReciters('afasy')[0].id).toBe('alafasy'); expect(searchReciters('السديس')[0].id).toBe('sudais'); expect(searchReciters('qqqzz')).toEqual([]); });
  it('describes every action', () => { for (const t of ACTION_TOOLS) { expect(t.description.length).toBeGreaterThan(20); expect(t.input_schema.type).toBe('object'); } });
});
describe('the companion', () => {
  it('makes a plan that fits the days it was given', async () => { const r = await runAction('plan_memorising', { from: 'Al-Mulk', days: 12 }); const p = useHifz.getState().plans.at(-1)!; expect(p.queue.length).toBeLessThanOrEqual(12); expect(p.queue.length).toBeGreaterThanOrEqual(8); expect(r.text).toContain(`${p.queue.length} portions`); });
  it('knows a reciter however the name is written', async () => { for (const [q, id] of [['Abdul Rahman Ibn Abdul Aziz as-Sudais', 'Sudais'], ['sudays', 'Sudais'], ['Sheikh Mishari Al Afasy', 'Afasy'], ['husari', 'Husary']]) expect((await runAction('change_settings', { reciter: q })).text).toContain(id); await expect(runAction('change_settings', { reciter: 'Xqzt Wvb' })).rejects.toThrow(); });
  it('changes the background, by name or to the next one', async () => { await run('change the background to the desert'); expect(useSettings.getState().scene).toBe('desert'); await run('mosque background please'); expect(useSettings.getState().scene).toBe('night'); await run('different background'); expect(useSettings.getState().scene).toBe('desert'); expect(useSettings.getState().theme).not.toBe(undefined); });
});
