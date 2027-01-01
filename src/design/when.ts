import { hijri, minuteOf, timesFor, type PrayerId } from '../worship/prayer';
import type { Settings } from '../state/settings';

/** When something is shown, and when a design takes over. Worked out on each device, from its own clock, place and calendar. */
export const SEASONS = { ramadan: 'Ramadan', nights: 'The last ten nights', eid: 'Eid al-Fitr', adha: 'Eid al-Adha', hajj: 'First ten days of Dhul Hijjah', friday: 'Friday', muharram: 'Muharram' } as const;
export type SeasonId = keyof typeof SEASONS;
export const MARKS = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha', midnight: 'Midnight' } as const;
/** A moment of the day: a prayer, or a clock time such as 21:30. */
export type Mark = string;
export interface When { season?: SeasonId[]; /** Days of the Hijri month. */ days?: [number, number]; between?: [Mark, Mark]; weekdays?: number[]; screen?: ('phone' | 'tablet' | 'desktop')[]; not?: boolean }
export interface Rule { id: string; name: string; theme: string; on?: boolean; /** The higher one wins. */ level: number; season?: SeasonId; hijri?: { month: number; from: number; to: number }; dates?: { from: string; to: string; yearly?: boolean }; weekdays?: number[]; between?: [Mark, Mark]; /** An Islamic day begins at sunset. */ sunset: boolean }
export interface Moment { now: Date; hijri: { year: number; month: number; day: number; length: number }; /** The Islamic day that began at the last sunset. */ eve: { year: number; month: number; day: number; length: number }; minute: number; marks: Record<PrayerId, number>; weekday: number; eveday: number }
type S = Pick<Settings, 'method' | 'hanafiAsr' | 'adjust' | 'place' | 'hijriOffset'>;
/** Where the day turns for someone who has not chosen a place yet. */
const USUAL: Record<PrayerId, number> = { fajr: 300, sunrise: 375, dhuhr: 735, asr: 930, maghrib: 1095, isha: 1185 };
export function moment(now: Date, s: S, shift = 0): Moment {
  const off = s.hijriOffset || shift; const t = timesFor(now, s); const zero = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(); const marks = { ...USUAL }; if (t) for (const k of Object.keys(marks) as PrayerId[]) { const m = (t[k].getTime() - zero) / 60000; if (Number.isFinite(m)) marks[k] = m; }
  const minute = minuteOf(now); const dark = minute >= marks.maghrib; const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12); const pick = (d: Date) => { const h = hijri(d, off); return { year: h.year, month: h.month, day: h.day, length: h.length }; }; const day = pick(now);
  return { now, hijri: day, eve: dark ? pick(next) : day, minute, marks, weekday: now.getDay(), eveday: dark ? (now.getDay() + 1) % 7 : now.getDay() };
}
export const minuteAt = (m: Mark, w: Moment): number => (m === 'midnight' ? 1440 : m in w.marks ? w.marks[m as PrayerId] : /^\d\d:\d\d$/.test(m) ? +m.slice(0, 2) * 60 + +m.slice(3) : 0);
export const inside = ([a, b]: [Mark, Mark], w: Moment) => { const x = minuteAt(a, w), y = minuteAt(b, w) % 1440; const n = w.minute; return x <= y ? n >= x && n < y : n >= x || n < y; };
/** `eve` counts a day from the sunset before it. */
export function isSeason(id: SeasonId, w: Moment, eve = true): boolean { const h = eve ? w.eve : w.hijri; switch (id) { case 'ramadan': return h.month === 9; case 'nights': return h.month === 9 && h.day >= 21; case 'eid': return h.month === 10 && h.day <= 3; case 'adha': return h.month === 12 && h.day >= 10 && h.day <= 13; case 'hajj': return h.month === 12 && h.day <= 10; case 'friday': return (eve ? w.eveday : w.weekday) === 5; case 'muharram': return h.month === 1; } }
export function holds(c: When | undefined, w: Moment, width: number): boolean {
  if (!c) return true; const ok = (!c.season?.length || c.season.some((s) => isSeason(s, w))) && (!c.days || (w.eve.day >= c.days[0] && w.eve.day <= c.days[1])) && (!c.between || inside(c.between, w)) && (!c.weekdays?.length || c.weekdays.includes(w.weekday)) && (!c.screen?.length || c.screen.includes(width >= 1120 ? 'desktop' : width >= 700 ? 'tablet' : 'phone')); return c.not ? !ok : ok;
}
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function due(r: Rule, w: Moment): boolean {
  if (r.on === false) return false; const h = r.sunset ? w.eve : w.hijri; if (r.season && !isSeason(r.season, w, r.sunset)) return false; if (r.hijri && !(h.month === r.hijri.month && h.day >= r.hijri.from && h.day <= r.hijri.to)) return false;
  if (r.dates) { const d = ymd(w.now); const { from, to, yearly } = r.dates; if (yearly) { const x = d.slice(5), a = from.slice(5), b = to.slice(5); if (!(a <= b ? x >= a && x <= b : x >= a || x <= b)) return false; } else if (d < from || d > to) return false; }
  if (r.weekdays?.length && !r.weekdays.includes(r.sunset ? w.eveday : w.weekday)) return false; if (r.between && !inside(r.between, w)) return false; return !!(r.season || r.hijri || r.dates || r.weekdays?.length || r.between);
}
/** The rule that decides now. Of two that hold, the higher one wins, and then the one further down the list. */
export const winner = (rules: Rule[], w: Moment): Rule | null => rules.filter((r) => due(r, w)).reduce<Rule | null>((a, b) => (!a || b.level >= a.level ? b : a), null);

const isMark = (m: unknown): m is Mark => typeof m === 'string' && (Object.hasOwn(MARKS, m) || /^([01]\d|2[0-3]):[0-5]\d$/.test(m)); const pair = (v: unknown): [Mark, Mark] | undefined => (Array.isArray(v) && v.length === 2 && isMark(v[0]) && isMark(v[1]) && v[0] !== v[1] ? [v[0], v[1]] : undefined);
const int = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or); const days = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x <= 6))] : []);
export function normaliseWhen(v: unknown): When | undefined {
  if (!v || typeof v !== 'object') return undefined; const q = v as Record<string, unknown>; const o: When = {}; const season = Array.isArray(q.season) ? q.season.filter((x): x is SeasonId => Object.hasOwn(SEASONS, String(x))) : []; if (season.length) o.season = season; if (Array.isArray(q.days) && q.days.length === 2) { const a = int(q.days[0], 1, 30, 1), b = int(q.days[1], 1, 30, 30); o.days = [Math.min(a, b), Math.max(a, b)]; }
  const b = pair(q.between); if (b) o.between = b; const wd = days(q.weekdays); if (wd.length) o.weekdays = wd; const sc = Array.isArray(q.screen) ? q.screen.filter((x): x is 'phone' => ['phone', 'tablet', 'desktop'].includes(String(x))) : []; if (sc.length && sc.length < 3) o.screen = sc; if (!Object.keys(o).length) return undefined; if (q.not === true) o.not = true; return o;
}
export function normaliseRules(v: unknown, themes: string[]): Rule[] {
  const date = (x: unknown) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !Number.isNaN(Date.parse(x));
  return (Array.isArray(v) ? v.slice(0, 40) : []).flatMap((x, i) => { const q = (x ?? {}) as Record<string, unknown>; if (!themes.includes(String(q.theme))) return []; const r: Rule = { id: typeof q.id === 'string' && /^[\w-]{1,40}$/.test(q.id) ? q.id : `r${i}`, name: (typeof q.name === 'string' ? q.name : '').replace(/[<>\u0000-\u001f]/g, ' ').trim().slice(0, 60) || 'Rule', theme: String(q.theme), level: int(q.level, 0, 100, 10), sunset: q.sunset !== false }; if (q.on === false) r.on = false; if (Object.hasOwn(SEASONS, String(q.season))) r.season = q.season as SeasonId;
    const h = q.hijri as Record<string, unknown> | undefined; if (h && typeof h === 'object') { const a = int(h.from, 1, 30, 1), b = int(h.to, 1, 30, 30); r.hijri = { month: int(h.month, 1, 12, 9), from: Math.min(a, b), to: Math.max(a, b) }; } const d = q.dates as Record<string, unknown> | undefined; if (d && date(d.from) && date(d.to)) r.dates = { from: d.from as string, to: d.to as string, ...(d.yearly === true ? { yearly: true } : {}) }; const wd = days(q.weekdays); if (wd.length) r.weekdays = wd; const b = pair(q.between); if (b) r.between = b; return [r]; });
}
/** How much of the Moon is lit and which way it is going, from its real movement (Meeus, chapter 48, low precision). 0 is new, 0.5 full, 1 new again. */
export function moonAge(d: Date): number {
  const T = (d.getTime() / 86400000 + 2440587.5 - 2451545) / 36525; const r = Math.PI / 180; const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, N = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T;
  const lon = 6.288774 * Math.sin(N * r) + 1.274027 * Math.sin((2 * D - N) * r) + 0.658314 * Math.sin(2 * D * r) + 0.213618 * Math.sin(2 * N * r) - 0.185116 * Math.sin(M * r) - 0.114332 * Math.sin(2 * F * r); const sun = 1.914602 * Math.sin(M * r) + 0.019993 * Math.sin(2 * M * r); const e = (((D + lon - sun) % 360) + 360) % 360; return e / 360;
}
/** The Moon of one Hijri day: where it truly is at noon that day. On the first and last days it is kept just wide enough to be seen, and on its own side. */
export function moonOfDay(date: Date, hijriDay: number, length = 30): number { const a = moonAge(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12)); const left = length - hijriDay; return hijriDay <= 4 ? Math.max(0.066 + hijriDay * 0.011, a > 0.5 ? 0 : a) : left <= 3 ? Math.min(0.923 - left * 0.011, a < 0.5 ? 1 : a) : a; }
export const phaseName = (a: number) => (a < 0.03 || a > 0.97 ? 'New moon' : a < 0.22 ? 'Waxing crescent' : a < 0.28 ? 'First quarter' : a < 0.47 ? 'Waxing gibbous' : a < 0.53 ? 'Full moon' : a < 0.72 ? 'Waning gibbous' : a < 0.78 ? 'Last quarter' : 'Waning crescent');
