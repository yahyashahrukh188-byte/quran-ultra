/** Where the sun and moon stand, and how the sky is coloured, worked out from the day's own prayer times. Minutes are counted from midnight. */
export interface Times { fajr: number; sunrise: number; dhuhr: number; asr: number; maghrib: number; isha: number }
export const USUAL: Times = { fajr: 300, sunrise: 385, dhuhr: 720, asr: 915, maghrib: 1055, isha: 1135 };
type Sky = [string, string, string];
const NIGHT: Sky = ['#050B1C', '#0D1B38', '#23385C'];
/** The colours of the day from top to horizon, each with the minute at which it is fully there. */
export function skies(t: Times): { at: number; c: Sky }[] {
  const l: { at: number; c: Sky }[] = [
    { at: 0, c: NIGHT }, { at: t.fajr - 15, c: NIGHT }, { at: t.fajr + 20, c: ['#0F1E45', '#33457F', '#8A7AA6'] }, { at: t.sunrise, c: ['#3E5F9E', '#C996A6', '#FFC48F'] }, { at: t.sunrise + 70, c: ['#4C9BDC', '#94CBEE', '#E2F1F4'] },
    { at: t.dhuhr, c: ['#2F87D8', '#74BCF0', '#CFEBF7'] }, { at: t.asr, c: ['#3F87C6', '#9CC4DC', '#F7DDB0'] }, { at: t.maghrib - 25, c: ['#44679F', '#E0A07C', '#FFC065'] }, { at: t.maghrib + 6, c: ['#2B3470', '#A75A86', '#FF8F66'] }, { at: t.isha - 10, c: ['#0C1636', '#2B2F62', '#5F4A78'] }, { at: t.isha + 25, c: NIGHT }];
  for (let i = 1; i < l.length; i++) l[i].at = Math.max(l[i].at, l[i - 1].at + 1); return l;
}
/** 0 when the sun rises, 1 when it sets. Below 0 or above 1 it is under the horizon. */
export const sunAt = (m: number, t: Times) => { 'worklet'; return (m - t.sunrise) / (t.maghrib - t.sunrise); };
/** The same for the moon, from sunset to sunrise. */
export const moonAt = (m: number, t: Times) => { 'worklet'; return ((m < (t.sunrise + t.maghrib) / 2 ? m + 1440 : m) - t.maghrib) / (t.sunrise + 1440 - t.maghrib); };
/** How dark it is, from 0 to 1. */
export const darkAt = (m: number, t: Times) => { 'worklet'; const x = m < t.dhuhr ? (t.sunrise - 5 - m) / Math.max(1, t.sunrise - t.fajr) : (m - t.maghrib - 4) / Math.max(1, t.isha - t.maghrib); return Math.max(0, Math.min(1, x)); };
/** The lit part of the moon on a day of the Hijri month: a thin crescent, half, full on the fourteenth, and back. */
export function moonPath(day: number, r: number): string {
  const age = Math.min(0.955, Math.max(0.045, (day - 0.2) / 29.53)); const wax = age < 0.5; const x = r * Math.cos(2 * Math.PI * age);
  // The outer edge is half a circle; the inner edge is half an ellipse that narrows and turns over as the month goes on.
  return wax ? `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(x).toFixed(2)} ${r} 0 0 ${x > 0 ? 0 : 1} 0 ${-r}Z` : `M0 ${-r}A${r} ${r} 0 0 0 0 ${r}A${Math.abs(x).toFixed(2)} ${r} 0 0 ${x > 0 ? 1 : 0} 0 ${-r}Z`;
}
