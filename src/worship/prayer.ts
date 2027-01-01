import { USUAL, type Times } from './daylight';
import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes, Qibla, type CalculationParameters } from 'adhan';
import uq from '@umalqura/core';
import type { Settings } from '../state/settings';

export const METHODS: { id: string; name: string; note: string }[] = [
  { id: 'MuslimWorldLeague', name: 'Muslim World League', note: 'Fajr 18°, Isha 17°' }, { id: 'UmmAlQura', name: 'Umm al-Qura, Makkah', note: 'Fajr 18.5°, Isha 90 minutes after Maghrib' },
  { id: 'Egyptian', name: 'Egyptian General Authority', note: 'Fajr 19.5°, Isha 17.5°' }, { id: 'Karachi', name: 'University of Islamic Sciences, Karachi', note: 'Fajr 18°, Isha 18°' },
  { id: 'NorthAmerica', name: 'ISNA, North America', note: 'Fajr 15°, Isha 15°' }, { id: 'MoonsightingCommittee', name: 'Moonsighting Committee', note: 'Fajr 18°, Isha 18°, seasonal' },
  { id: 'Dubai', name: 'Dubai', note: 'Fajr 18.2°, Isha 18.2°' }, { id: 'Kuwait', name: 'Kuwait', note: 'Fajr 18°, Isha 17.5°' }, { id: 'Qatar', name: 'Qatar', note: 'Fajr 18°, Isha 90 minutes after Maghrib' },
  { id: 'Singapore', name: 'Singapore', note: 'Fajr 20°, Isha 18°' }, { id: 'Turkey', name: 'Diyanet, Türkiye', note: 'Fajr 18°, Isha 17°' }, { id: 'Tehran', name: 'Tehran', note: 'Fajr 17.7°, Isha 14°' },
];
export type PrayerId = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const PRAYERS: { id: PrayerId; name: string }[] = [{ id: 'fajr', name: 'Fajr' }, { id: 'sunrise', name: 'Sunrise' }, { id: 'dhuhr', name: 'Dhuhr' }, { id: 'asr', name: 'Asr' }, { id: 'maghrib', name: 'Maghrib' }, { id: 'isha', name: 'Isha' }];
type S = Pick<Settings, 'method' | 'hanafiAsr' | 'adjust' | 'place'>;
export function timesFor(date: Date, s: S): Record<PrayerId, Date> | null {
  if (!s.place) return null;
  const make = (CalculationMethod as unknown as Record<string, () => CalculationParameters>)[s.method] ?? CalculationMethod.MuslimWorldLeague; const p = make(); const at = new Coordinates(s.place.lat, s.place.lng);
  p.madhab = s.hanafiAsr ? Madhab.Hanafi : Madhab.Shafi; p.highLatitudeRule = HighLatitudeRule.recommended(at);
  for (const { id } of PRAYERS) (p.adjustments as unknown as Record<string, number>)[id] = s.adjust[id] ?? 0;
  const t = new PrayerTimes(at, date, p); return { fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha };
}
export function nextPrayer(now: Date, s: S): { id: PrayerId; name: string; at: Date } | null {
  for (const d of [0, 1]) { const day = new Date(now); day.setDate(day.getDate() + d); const t = timesFor(day, s); if (!t) return null; for (const p of PRAYERS) if (p.id !== 'sunrise' && t[p.id] > now) return { ...p, at: t[p.id] }; }
  return null;
}
export const qibla = (lat: number, lng: number) => Qibla(new Coordinates(lat, lng));
export const clock = (d: Date) => (Number.isNaN(d.getTime()) ? 'Not available' : d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }));
export const until = (d: Date, now = new Date()) => { const m = Math.max(0, Math.round((d.getTime() - now.getTime()) / 60000)); const h = Math.floor(m / 60); return h ? `In ${h} h ${m % 60} min` : m ? `In ${m} min` : 'Now'; };
const MONTHS = ['Muḥarram', 'Ṣafar', 'Rabīʿ al-Awwal', 'Rabīʿ al-Thānī', 'Jumādā al-Ūlā', 'Jumādā al-Ākhirah', 'Rajab', 'Shaʿbān', 'Ramaḍān', 'Shawwāl', 'Dhū al-Qaʿdah', 'Dhū al-Ḥijjah'];
export interface Hijri { year: number; month: number; day: number; monthName: string; length: number }
/** Umm al-Qura calendar, with the day offset people use to match a local sighting. */
export function hijri(date: Date, offset = 0): Hijri { const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12); const h = uq(d); return { year: h.hy, month: h.hm, day: h.hd, monthName: MONTHS[h.hm - 1], length: h.daysInMonth }; }
/** The authority people in a country usually follow. A starting point; it can be changed at any time. */
export const methodFor = (iso: string | null | undefined): string | null => ({ SA: 'UmmAlQura', YE: 'UmmAlQura', EG: 'Egyptian', SD: 'Egyptian', LY: 'Egyptian', SY: 'Egyptian', LB: 'Egyptian', PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi', US: 'NorthAmerica', CA: 'NorthAmerica', GB: 'MoonsightingCommittee', AE: 'Dubai', KW: 'Kuwait', QA: 'Qatar', SG: 'Singapore', MY: 'Singapore', ID: 'Singapore', BN: 'Singapore', TR: 'Turkey', IR: 'Tehran' } as Record<string, string>)[iso ?? ''] ?? null;

/** The day's times as minutes after midnight, for drawing the sky. */
export function skyTimes(now: Date, s: S): Times { const t = timesFor(now, s); if (!t) return USUAL; const zero = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(); const m = (d: Date) => (d.getTime() - zero) / 60000; const r = { fajr: m(t.fajr), sunrise: m(t.sunrise), dhuhr: m(t.dhuhr), asr: m(t.asr), maghrib: m(t.maghrib), isha: m(t.isha) }; return Object.values(r).every(Number.isFinite) && r.sunrise < r.maghrib ? r : USUAL; }
export const minuteOf = (d: Date) => d.getHours() * 60 + d.getMinutes();
