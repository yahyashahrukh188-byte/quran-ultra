import { describe, expect, it } from 'vitest';
import { USUAL as t, darkAt, moonAt, moonPath, skies, sunAt } from '../src/worship/sky';
describe('the sky over the prayer times', () => {
  it('raises the sun at sunrise and sets it at Maghrib', () => { expect(sunAt(t.sunrise, t)).toBe(0); expect(sunAt(t.maghrib, t)).toBe(1); expect(sunAt(t.dhuhr, t)).toBeCloseTo(0.5, 1); });
  it('carries the moon through midnight without a jump', () => { expect(moonAt(t.maghrib, t)).toBe(0); expect(moonAt(t.sunrise, t)).toBe(1); expect(moonAt(0, t) - moonAt(1439, t)).toBeLessThan(0.01); });
  it('is light by day and dark after Isha', () => { expect(darkAt(t.dhuhr, t)).toBe(0); expect(darkAt(t.isha + 5, t)).toBe(1); expect(darkAt(60, t)).toBe(1); });
  it('keeps the colours in order, even when Isha is close to Maghrib', () => { const l = skies({ ...t, isha: t.maghrib + 5 }); for (let i = 1; i < l.length; i++) expect(l[i].at).toBeGreaterThan(l[i - 1].at); });
  it('draws a moon for every day of the month', () => { for (let d = 1; d <= 30; d++) expect(moonPath(d, 20)).not.toMatch(/NaN/); });
});
