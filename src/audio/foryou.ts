import { SURAHS } from '../data/quran';
import { YOURS, liking, type Liked } from './liking';
import { RECITERS, type Reciter } from './reciters';
/** One sitting with one surah in one voice. Kept on this device only. */
export interface Heard { r: string; s: number; at: number; sec: number }
const SITTING = 45 * 60000; const REAL = 40;
/** Adds seconds to the sitting that is going on, or begins another. The oldest are let go. */
export function hear(log: Heard[], r: string, s: number, sec: number, now = Date.now()): Heard[] {
  const l = log[log.length - 1]; if (l && l.r === r && l.s === s && now - l.at < SITTING) return [...log.slice(0, -1), { ...l, at: now, sec: Math.round(l.sec + sec) }]; return [...log, { r, s, at: now, sec: Math.round(sec) }].slice(-400);
}
const bones = (w: string) => w[0] + w.slice(1).replace(/[aeiouyw]/g, '').replace(/(.)\1+/g, '$1');
const words = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’ʿʾ]/g, '').split(/[^a-z]+/).filter((w) => w && !/^(al|as|ash|ar|ad|at|an|az|el|bin|ibn)$/.test(w)).map((w) => bones(w.replace(/^al(?=[^aeiou])/, '')));
/** The same person under two spellings, such as Yasser ad-Dussary and Yasser Al-Dosari. */
export function samePerson(a: string, b: string): boolean { const x = words(a), y = words(b); if (!x.length || !y.length) return false; const p = x[0].slice(0, 3), q = y[0].slice(0, 3); return x[x.length - 1] === y[y.length - 1] && (x.length === 1 || y.length === 1 || p === q); }
/** Voices with something real in common, taken from who they are. */
const CIRCLES: [string, string[]][] = [
  ['Also an imam of the Grand Mosque in Makkah', ['muaiqly', 'sudais', 'juhaynee', 'shuraym', 'dussary', 'jaber']], ['Also an imam of the Prophet’s Mosque in Madinah', ['budair', 'qasim', 'ayyoub', 'hudhaify']], ['Another of the great Egyptian reciters', ['minshawi', 'abdulbasit', 'husary', 'tablawi', 'jibreel']],
];
/** Surahs many people love to listen to, long enough to settle into. */
const ABOUT: [number, string][] = [[19, 'The story of Maryam and ʿĪsā'], [12, 'The whole story of Yūsuf'], [55, 'The mercies of ar-Raḥmān, one by one'], [36, 'Often called the heart of the Quran'], [67, 'Thirty ayahs, many read it each night'], [20, 'Mūsā, from the fire to the sea'], [50, 'Short, strong ayahs on the return to Allah'], [56, 'The three groups on the last day'], [18, 'Four stories, read by many on Friday'], [25, 'Ends with the servants of ar-Raḥmān'], [76, 'The reward of the patient'], [14, 'The duʿāʾ of Ibrāhīm'], [73, 'About standing in prayer at night'], [32, 'Often read in Fajr on Friday'], [31, 'Luqmān’s advice to his son'], [39, 'Do not despair of the mercy of Allah'], [53, 'Short ayahs with one steady rhyme'], [78, 'The opening of the last juz'], [71, 'Nūḥ calling his people'], [75, 'The day of standing up again']];
const LOVED = ABOUT.map(([n]) => n); const about = new Map(ABOUT);
export interface Pick { reciter: Reciter; surah: number; why: string }
export interface ForYou { who: Reciter; /** Sure enough to say so. */ sure: boolean; picks: Pick[] }
export interface Taste { liked: Liked; stars: string[]; log: Heard[]; reciter: string; all: Reciter[]; now: Date; /** Suggest something even for someone new. */ anyway?: boolean }
const day = (t: number) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000);
/** Their voice, and what to hear in it now. Works from what was played and chosen, never from a guess about the person. */
export function forYou(t: Taste): ForYou | null {
  const now = t.now.getTime(); const real = t.log.filter((h) => h.sec >= REAL); const by = new Map([...RECITERS, ...t.all].map((r) => [r.id, r])); const score = (id: string) => liking(t.liked, id, now) + (t.stars.includes(id) ? 4 : 0) + (id === t.reciter ? 0.5 : 0);
  const top = [...by.keys()].sort((a, b) => score(b) - score(a))[0]; const sure = score(top) >= YOURS; if (!sure && !t.anyway) return null; const who = sure ? by.get(top)! : by.get(t.reciter) ?? RECITERS[0];
  const picks: Pick[] = []; const has = (r: Reciter, s: number) => !r.surahs || r.surahs.includes(s); const add = (reciter: Reciter | undefined, surah: number | undefined, why: string) => { if (reciter && surah && has(reciter, surah) && !picks.some((p) => p.surah === surah && p.reciter.id === reciter.id)) picks.push({ reciter, surah, why }); };
  const hour = t.now.getHours(); const near = (h: Heard) => { const d = Math.abs(new Date(h.at).getHours() - hour); return Math.min(d, 24 - d) <= 1; };
  const usual = new Map<number, Set<number>>(); for (const h of real) if (near(h)) (usual.get(h.s) ?? usual.set(h.s, new Set()).get(h.s)!).add(day(h.at)); const habit = [...usual].filter(([, d]) => d.size >= 3).sort((a, b) => b[1].size - a[1].size)[0]; if (habit) add(who, habit[0], 'You often listen to this around now');
  if (t.now.getDay() === 5 && hour < 18) add(who, 18, 'For Friday');
  const mine = new Set(real.filter((h) => h.r === who.id || samePerson(by.get(h.r)?.name ?? '', who.name)).map((h) => h.s)); const turn = mine.size ? day(now) % LOVED.length : 0; const round = [...LOVED.slice(turn), ...LOVED.slice(0, turn)]; const fresh = round.filter((s) => !mine.has(s) && has(who, s) && !picks.some((p) => p.surah === s));
  const count = new Map<number, number>(); for (const h of real) count.set(h.s, (count.get(h.s) ?? 0) + h.sec); const fond = [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
  for (const s of fresh.slice(0, 2)) add(who, s, about.get(s)!);
  const other = t.all.find((r) => r.id !== who.id && !by.get(r.id)?.whole && samePerson(r.name, who.name) && (!r.surahs || r.surahs.length > 20)); if (other) { const s = [fond, ...round].find((x) => x && has(other, x)); add(other, s, `Another recording by him${/\d{4}/.test(other.about) ? `, ${other.about.match(/\d{4}/)![0]}` : other.style && other.style !== who.style ? `, ${other.style.toLowerCase()}` : ''}`); }
  const id = RECITERS.find((r) => r.id === who.id)?.id ?? RECITERS.find((r) => samePerson(r.name, who.name))?.id; const circle = CIRCLES.find(([, ids]) => id && ids.includes(id)); if (circle) { const pool = circle[1].filter((x) => x !== id); const quiet = pool.filter((x) => !real.some((h) => h.r === x)); const next = (quiet.length ? quiet : pool)[day(now) % (quiet.length || pool.length)]; add(by.get(next), fond ?? fresh[2] ?? round[2], circle[0]); }
  for (const s of fresh.slice(2, 5)) add(who, s, about.get(s)!); if (!fresh.length && fond) add(who, fond, 'The one you listen to most');
  return { who, sure, picks: picks.slice(0, 6) };
}
/** What has been learned, in plain sentences. */
export function learned(t: Taste): string[] {
  const now = t.now.getTime(); const by = new Map([...RECITERS, ...t.all].map((r) => [r.id, r])); const out: string[] = []; const names = [...new Set([...t.stars, ...Object.keys(t.liked).filter((id) => liking(t.liked, id, now) >= YOURS).sort((a, b) => liking(t.liked, b, now) - liking(t.liked, a, now))].map((id) => by.get(id)?.name).filter((n): n is string => !!n))].slice(0, 4); if (names.length) out.push(`Likes listening to ${names.join(', ')}`);
  const count = new Map<number, number>(); for (const h of t.log) if (h.sec >= REAL) count.set(h.s, (count.get(h.s) ?? 0) + 1); const most = [...count].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4); if (most.length) out.push(`Often plays ${most.map(([s]) => SURAHS[s - 1].name).join(', ')}`);
  const hours = t.log.filter((h) => h.sec >= REAL).map((h) => new Date(h.at).getHours()); if (hours.length >= 6) { const part = (h: number) => (h < 5 || h >= 21 ? 'at night' : h < 12 ? 'in the morning' : h < 17 ? 'in the afternoon' : 'in the evening'); const n = new Map<string, number>(); for (const h of hours) n.set(part(h), (n.get(part(h)) ?? 0) + 1); const [p, c] = [...n].sort((a, b) => b[1] - a[1])[0]; if (c / hours.length >= 0.5) out.push(`Usually listens ${p}`); }
  return out;
}
