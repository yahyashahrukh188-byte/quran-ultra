import { ask } from '../data/net';
import { create } from 'zustand';
import { getJSON, setJSON } from '../data/files';
import { SURAHS, wordCount } from '../data/quran';
import { PREVIEW, PREVIEW_NOTE } from '../data/quranCom';
import type { Segment } from '../data/quranCom';
import { RECITERS, type Reciter } from './reciters';

/** Hundreds more recitations from MP3Quran's public API. Only the reading of Ḥafṣ is listed, because that is the text this app shows. */
const API = 'https://api.mp3quran.net';
interface Rec { code: string | null; style: string; has_ayah_timings: boolean; title?: string; recorded_year?: number; coverage: { surahs: number[] }; reciter?: { code: string; name: string }; riwayahs: { code: string }[] }
interface Saved { at: number; list: Reciter[] }
interface State { list: Reciter[]; state: 'idle' | 'loading' | 'ready' | 'failed'; error: string }
export const useCatalogue = create<State>()(() => ({ list: [], state: 'idle', error: '' }));
const styles: Record<string, string> = { murattal: 'Murattal', mujawwad: 'Mujawwad', muallim: 'Teaching', featured: 'Featured', archival: 'Archive' };

async function get<T>(path: string): Promise<T> {
  if (PREVIEW) throw new Error(PREVIEW_NOTE);
  let r: Response; try { r = await ask(API + path); } catch { throw new Error('No connection. Tap play to try again.'); }
  if (!r.ok) throw new Error(r.status === 404 ? 'This reciter has not recorded this surah.' : "The recitation site is not answering right now. Try again in a moment, or choose another reciter.");
  return r.json() as Promise<T>;
}
export function toReciter(r: Rec): Reciter | null {
  if (!r.code || !r.reciter || !r.has_ayah_timings || !r.riwayahs.some((x) => x.code === 'hafs_an_asim')) return null;
  const all = r.coverage.surahs.length >= 114; const bits = [r.title, r.recorded_year ? `Recorded ${r.recorded_year}` : ''].filter(Boolean);
  return { id: `mq:${r.code}`, name: r.reciter.name, ar: '', style: styles[r.style] ?? 'Murattal', about: bits.length ? `${bits.join('. ')}.` : 'Streamed from MP3Quran.', mq: r.code, surahs: all ? undefined : r.coverage.surahs };
}
let running: Promise<void> | null = null;
export function loadCatalogue(): Promise<void> {
  if (useCatalogue.getState().state === 'ready') return Promise.resolve();
  return (running ??= (async () => {
    const saved = await getJSON<Saved>('reciters-v1'); if (saved?.list.length) useCatalogue.setState({ list: others(saved.list), state: 'ready' });
    if (saved && Date.now() - saved.at < 7 * 86400000) return;
    if (!saved) useCatalogue.setState({ state: 'loading', error: '' });
    try {
      const list: Reciter[] = []; let next: string | null = '/v4/recitations?locale=en&riwayah=hafs_an_asim&has=ayah_timings';
      for (let n = 0; next && n < 30; n++) { const page: { data: Rec[]; links?: { next?: string | null } } = await get(next); for (const r of page.data) { const x = toReciter(r); if (x) list.push(x); } next = page.links?.next ? page.links.next.replace(API, '') : null; }
      list.sort((a, b) => a.name.localeCompare(b.name)); if (list.length) { useCatalogue.setState({ list: others(list), state: 'ready', error: '' }); await setJSON('reciters-v1', { at: Date.now(), list }); }
    } catch (e) { if (!saved) useCatalogue.setState({ state: 'failed', error: e instanceof Error ? e.message : 'The list could not be loaded.' }); }
  })().finally(() => { running = null; }));
}
/** Someone chosen earlier is remembered, so their name shows before the full list has loaded. */
const own = new Map(RECITERS.filter((r) => r.mq).map((r) => [`mq:${r.mq}`, r]));
/** The same recordings as the ones listed first are not listed twice. */
const others = (l: Reciter[]) => l.filter((r) => !own.has(r.id));
export const findReciter = (id: string): Reciter => (own.has(id) ? { ...own.get(id)!, id, whole: undefined, dirs: undefined, timed: undefined } : undefined) ?? RECITERS.find((r) => r.id === id) ?? useCatalogue.getState().list.find((r) => r.id === id) ?? (id.startsWith('mq:') ? { id, name: id.slice(3).split('/')[0].split('-').map((w) => w[0]?.toUpperCase() + w.slice(1)).join(' '), ar: '', style: '', about: '', mq: id.slice(3) } : RECITERS[0]);
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f'’ʿʾ-]/g, ' ').toLowerCase().replace(/\b(al|as|ash|ar|ad|at|el|abdul|abdel|abd)\b/g, ' ').replace(/[^a-z\u0600-\u06ff ]/g, '').replace(/\s+/g, ' ').trim();
const loose = (s: string) => plain(s).replace(/([a-z])\1+/g, '$1').replace(/[aeiou]/g, '').replace(/ /g, '');
export function searchReciters(q: string): Reciter[] {
  const all = [...RECITERS, ...useCatalogue.getState().list]; const p = plain(q); if (!p) return /[\u0600-\u06ff]/.test(q) ? all.filter((r) => r.ar.includes(q.trim())) : all;
  const exact = all.filter((r) => plain(r.name).includes(p) || r.ar.includes(q.trim())); if (exact.length) return exact;
  const l = loose(q); return l.length < 2 ? [] : all.filter((r) => loose(r.name).includes(l));
}

/** A whole-surah recording: where each ayah and word falls, in milliseconds. */
export interface SurahFile { url: string; ayahs: { ayah: number | null; from: number; to: number; segments: Segment[] }[] }
export function readTimings(surah: number, ayahs: (number | string | null)[][], words: number[][]): SurahFile['ayahs'] {
  const s = SURAHS[surah - 1]; const by = new Map<number, Segment[]>();
  for (const [a, w, from, to] of words) { if (a < 1 || a > s.count || !(to > from) || w < 1 || w > wordCount(s.first + a - 1)) continue; const l = by.get(a) ?? []; l.push([w - 1, w, from, to]); by.set(a, l); }
  const out: SurahFile['ayahs'] = [];
  for (const [a, from, to] of ayahs as number[][]) if (to > from && a <= s.count) out.push({ ayah: a < 1 ? null : s.first + a - 1, from, to, segments: (by.get(a) ?? []).sort((x, y) => x[2] - y[2]) });
  return out.sort((x, y) => x.from - y.from);
}
export async function surahFile(code: string, surah: number, high: boolean): Promise<SurahFile> {
  const key = `mq-${code}-${surah}-${high ? 'h' : 'l'}`; const hit = await getJSON<SurahFile>(key); if (hit) return hit;
  const base = `/v4/recitations/${code}/surahs/${surah}`;
  const [f, a, w] = await Promise.all([
    get<{ data: { files: Record<string, { url: string } | undefined> } }>(base),
    get<{ data: { ayahs: (number | string | null)[][] } }>(`${base}/ayah-timings`),
    get<{ data: { words: number[][] } }>(`${base}/word-timings`).catch(() => ({ data: { words: [] as number[][] } })),
  ]);
  const url = (high ? f.data.files.original ?? f.data.files.mp3_64 : f.data.files.mp3_64 ?? f.data.files.original)?.url; if (!url) throw new Error('This reciter has not recorded this surah.');
  const ayahs = readTimings(surah, a.data.ayahs, w.data.words); const count = new Set(ayahs.filter((x) => x.ayah !== null).map((x) => x.ayah)).size;
  if (count !== SURAHS[surah - 1].count) throw new Error('The timings for this recording are incomplete, so it cannot be followed. Try another reciter.');
  const file = { url, ayahs }; setJSON(key, file).catch(() => {}); return file;
}
