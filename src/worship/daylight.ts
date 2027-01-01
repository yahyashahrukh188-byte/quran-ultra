/** Where the sun and moon stand, and which light is in the sky, worked out from the day's own prayer times. Minutes are counted from midnight. */
export interface Times { fajr: number; sunrise: number; dhuhr: number; asr: number; maghrib: number; isha: number }
export const USUAL: Times = { fajr: 300, sunrise: 385, dhuhr: 720, asr: 915, maghrib: 1055, isha: 1135 };
export type Light = 'night' | 'dawn' | 'sunrise' | 'morning' | 'noon' | 'asr' | 'golden' | 'sunset' | 'dusk';
/** The pictures of the day in order, each with the minute at which it is fully there. */
export function lights(t: Times): { at: number; id: Light }[] {
  const l: { at: number; id: Light }[] = [{ at: 0, id: 'night' }, { at: t.fajr - 12, id: 'night' }, { at: t.fajr + 32, id: 'dawn' }, { at: t.sunrise + 4, id: 'sunrise' }, { at: t.sunrise + 75, id: 'morning' }, { at: t.dhuhr, id: 'noon' }, { at: t.asr, id: 'asr' }, { at: t.maghrib - 28, id: 'golden' }, { at: t.maghrib + 2, id: 'sunset' }, { at: t.maghrib + 26, id: 'dusk' }, { at: t.isha + 10, id: 'night' }];
  for (let i = 1; i < l.length; i++) l[i].at = Math.max(l[i].at, l[i - 1].at + 1); return l;
}
/** 0 when the sun rises, 1 when it sets. Below 0 or above 1 it is under the horizon. */
export const sunAt = (m: number, t: Times) => { 'worklet'; return (m - t.sunrise) / (t.maghrib - t.sunrise); };
/** The same for the moon, from sunset to sunrise. */
export const moonAt = (m: number, t: Times) => { 'worklet'; return ((m < (t.sunrise + t.maghrib) / 2 ? m + 1440 : m) - t.maghrib) / (t.sunrise + 1440 - t.maghrib); };
/** How dark it is, from 0 to 1. */
export const darkAt = (m: number, t: Times) => { 'worklet'; const x = m < t.dhuhr ? (t.sunrise - 5 - m) / Math.max(1, t.sunrise - t.fajr) : (m - t.maghrib - 4) / Math.max(1, t.isha - t.maghrib); return Math.max(0, Math.min(1, x)); };
/** The shapes the pictures were made in: two for cards and two that fill the screen. With the camera that made them: how wide the sun's path is, how high it climbs, and the angle of view. */
export const SHOTS = { tall: { w: 1000, h: 1080, side: 22, high: 34, fov: 58, hz: 0.64 }, wide: { w: 1200, h: 640, side: 26, high: 19, fov: 40, hz: 0.64 }, port: { w: 900, h: 1800, side: 15, high: 34, fov: 74, hz: 0.7 }, land: { w: 1600, h: 1100, side: 26, high: 24, fov: 50, hz: 0.66 } } as const;
export type Shot = keyof typeof SHOTS;
/** Where something `k` of the way along its path appears in the picture, from 0 to 1 across and down. The same camera, so the light falls from where the sun is. */
export function placeAt(k: number, side: number, high: number, fov: number, ratio: number, hz: number): { x: number; y: number } { 'worklet'; const D = Math.PI / 180; const az = (-side + 2 * side * k) * D; const el = high * Math.sin(Math.PI * Math.max(-0.5, Math.min(1.5, k))) * D; const f = 1 / Math.tan((fov * D) / 2); return { x: 0.5 + (Math.tan(az) * f) / (2 * ratio), y: hz - ((Math.tan(el) / Math.cos(az)) * f) / 2 }; }
