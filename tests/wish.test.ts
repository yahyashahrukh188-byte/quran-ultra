import { describe, expect, it } from 'vitest';
import { PLAIN, contrast, normalise } from '../src/design/look';
import { hue, wish } from '../studio/wish';
const go = (t: string) => { const r = wish(t, PLAIN); return { ...r, look: normalise(r.look) }; }; const order = (l: typeof PLAIN) => l.home.filter((b) => !b.hidden).map((b) => b.type);
describe('asking for a design in plain words', () => {
  it('knows colours', () => { expect(hue('#1f9')).toBe('#11FF99'); expect(hue('dark blue')).not.toBe(hue('blue')); expect(hue('nice')).toBeNull(); });
  it('colours the buttons in both dark and light, and keeps them readable', () => { const { look, left } = go('I want emerald buttons'); expect(left).toEqual([]); expect(look.dark.accent).toBeTruthy(); expect(look.light.accent).toBeTruthy(); expect(contrast(look.light.accent!, '#FFFFFF')).toBeGreaterThan(3.6); });
  it('colours the whole app', () => { const { look } = go('make it blue'); expect(look.scene).toBe('plain'); expect(look.dark.bg).toBeTruthy(); expect(look.dark.accent).toBeTruthy(); });
  it('colours one part', () => { const { look } = go('make the prayer card dark green'); expect(look.home.find((b) => b.type === 'prayer')?.tint).toBe('#205633'); expect(look.dark).toEqual({}); });
  it('moves parts', () => { expect(order(go('move the ayah to the top').look)[1]).toBe('ayah'); const o = order(go('put bookmarks above the main buttons').look); expect(o.indexOf('bookmarks')).toBe(o.indexOf('actions') - 1); });
  it('does several things at once', () => { const { look, did, left } = go('hide the circles, rounder corners and add lanterns'); expect(left).toEqual([]); expect(did.length).toBe(3); expect(order(look)).not.toContain('rings'); expect(look.decor).toBe('lanterns'); expect(look.round).toBeGreaterThan(20); });
  it('makes it less glassy', () => { expect(go('it is too glassy').look.glass).toBe('calm'); });
  it('adds a card with the right words', () => { const c = go('add a card saying Read Al-Kahf today').look.home.find((b) => b.type === 'card'); expect(c?.title).toBe('Read Al-Kahf today'); });
  it('uses a ready design', () => { expect(go('make it like eid').look.name).toBe('Eid Celebration'); });
  it('leaves what it does not understand for the AI', () => { expect(go('make it feel like a calm garden after rain').left.length).toBe(1); expect(go('a calm Laylat al-Qadr night').left.length).toBe(1); expect(go('desert background').look.scene).toBe('desert'); });
  it('never removes continue reading', () => { expect(go('remove continue reading').left.length).toBe(1); });
  it('keeps every colour readable, whatever is asked', () => { for (const c of ['yellow', 'white', 'black', 'red', 'navy', 'pink']) for (const a of ['background', 'buttons', 'cards', 'text']) { const n: string[] = []; normalise(wish(`${c} ${a}`, PLAIN).look, n); expect(n, `${c} ${a}`).toEqual([]); } });
});
