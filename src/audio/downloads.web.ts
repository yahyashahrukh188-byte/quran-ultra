import { SURAHS } from '../data/quran';
import { wholeSurah } from '../data/quranCom';
import { erase, read, write } from '../data/idb.web';
import { useSettings } from '../state/settings';
import { findReciter, surahFile } from './catalogue';
import { finished, forget, isKept, keepAll, keyFor, mark, useDownloads } from './kept';
import { sourcesFor } from './sources';
export { keyFor, missing, stopAll, useDownloads } from './kept';

/** Recitations saved in the browser. A surah is one recording, or a list of ayahs for reciters published that way. */
interface Kept { whole?: Blob; ayahs?: Blob[] }
const urls = new Map<string, string[]>(); /** Surahs saved as separate ayahs. */ const split = new Set<string>();
const release = (k: string) => { urls.get(k)?.forEach((u) => URL.revokeObjectURL(u)); urls.delete(k); };
/** Opens a saved surah so it can be played at once. Forgets it if the browser has cleared it. */
export async function openKept(reciter: string, surah: number): Promise<void> {
  const k = keyFor(reciter, surah); if (!isKept(reciter, surah) || urls.has(k)) return; const v = await read<Kept>('audio', k).catch(() => undefined); if (!v) { forget(k); return; }
  if (v.ayahs) split.add(k); else split.delete(k);
  if (urls.size > 4) release(urls.keys().next().value!); urls.set(k, (v.ayahs ?? [v.whole!]).map((b) => URL.createObjectURL(b)));
}
export const localSurah = (reciter: string, surah: number): string | null => (split.has(keyFor(reciter, surah)) ? null : urls.get(keyFor(reciter, surah))?.[0] ?? null);
export const localUri = (reciter: string, surah: number, ayah: number): string | null => (split.has(keyFor(reciter, surah)) ? urls.get(keyFor(reciter, surah))?.[ayah - 1] ?? null : null);

async function get(url: string, on?: (part: number) => void): Promise<Blob> {
  for (let n = 0; ; n++) try {
    const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`The recitation server answered ${r.status}.`); const total = Number(r.headers.get('content-length')) || 0; const reader = r.body.getReader(); const parts: Uint8Array<ArrayBuffer>[] = []; let have = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value as Uint8Array<ArrayBuffer>); have += value.length; if (total) on?.(Math.min(0.99, have / total)); } if (!have || (total && have < total)) throw new Error('The download stopped early.'); return new Blob(parts, { type: 'audio/mpeg' });
  } catch (e) { if (n >= 3) throw e instanceof TypeError ? new Error('No connection. Try again when you are online.') : e; await new Promise((z) => setTimeout(z, 900 * 2 ** n)); }
}
export async function downloadSurah(reciter: string, surah: number): Promise<void> {
  const k = keyFor(reciter, surah); if (isKept(reciter, surah) || useDownloads.getState().progress[k] !== undefined) return; mark(k, 0); let shown = 0; const show = (p: number) => { if (p - shown > 0.01) { shown = p; mark(k, p); } };
  try {
    await navigator.storage?.persist?.().catch(() => false); const r = findReciter(reciter); let kept: Kept;
    if (r.mq || r.whole) { const f = r.whole ? await wholeSurah(r.whole, surah) : await surahFile(r.mq!, surah, useSettings.getState().highQuality); if (r.whole && SURAHS[surah - 1].basmalah) await wholeSurah(r.whole, 1).catch(() => {}); kept = { whole: await get(f.url, show) }; }
    else { const list = await sourcesFor(reciter, surah); const ayahs: Blob[] = new Array(list.length); let next = 0, done = 0; const work = async () => { while (next < list.length) { const n = next++; ayahs[n] = await get(list[n].url); show(++done / list.length); } }; await Promise.all([work(), work(), work(), work()]); kept = { ayahs }; }
    await write('audio', k, kept); finished(k, (kept.ayahs ?? [kept.whole!]).reduce((n, b) => n + b.size, 0));
  } catch (e) { const full = e instanceof Error && /quota|space/i.test(`${e.name} ${e.message}`); mark(k, undefined, full ? 'There is not enough space on this device.' : e instanceof Error ? e.message : 'The download stopped. Try again.'); }
}
export async function deleteSurah(reciter: string, surah: number) { const k = keyFor(reciter, surah); forget(k); release(k); await erase('audio', k).catch(() => {}); }
export const downloadAll = (reciter: string) => keepAll(reciter, downloadSurah);
