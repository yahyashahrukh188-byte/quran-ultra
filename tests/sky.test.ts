import { describe, expect, it } from 'vitest';
import { HORIZON, SHOTS, USUAL as t, darkAt, lights, moonAt, placeAt, sunAt } from '../src/worship/sky';
describe('the sky over the prayer times', () => {
  it('raises the sun at sunrise and sets it at Maghrib', () => { expect(sunAt(t.sunrise, t)).toBe(0); expect(sunAt(t.maghrib, t)).toBe(1); expect(sunAt(t.dhuhr, t)).toBeCloseTo(0.5, 1); });
  it('carries the moon through midnight without a jump', () => { expect(moonAt(t.maghrib, t)).toBe(0); expect(moonAt(t.sunrise, t)).toBe(1); expect(moonAt(0, t) - moonAt(1439, t)).toBeLessThan(0.01); });
  it('is light by day and dark after Isha', () => { expect(darkAt(t.dhuhr, t)).toBe(0); expect(darkAt(t.isha + 5, t)).toBe(1); expect(darkAt(60, t)).toBe(1); });
  it('keeps the lights in order, even when Isha is close to Maghrib', () => { const l = lights({ ...t, isha: t.maghrib + 5 }); for (let i = 1; i < l.length; i++) expect(l[i].at).toBeGreaterThan(l[i - 1].at); });
  it('puts the sun on the horizon at sunrise, high at noon, and always inside the picture', () => { for (const s of Object.values(SHOTS)) { const p = (k: number) => placeAt(k, s.side, s.high, s.fov, s.w / s.h); expect(p(0).y).toBeCloseTo(HORIZON, 5); expect(p(0.5).x).toBeCloseTo(0.5, 5); for (let k = 0; k <= 1; k += 0.05) { expect(p(k).x).toBeGreaterThan(0.03); expect(p(k).x).toBeLessThan(0.97); expect(p(k).y).toBeGreaterThan(0.03); } } });
});
