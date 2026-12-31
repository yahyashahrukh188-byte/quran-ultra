import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from '../state/storage';
import { SURAHS } from '../data/quran';
import { findReciter } from './catalogue';

/** What is kept on this device. `done` holds the size in bytes of each finished surah. */
interface D { done: Record<string, number>; progress: Record<string, number>; failed: Record<string, string>; /** Surahs still to come, when a whole reciter is being saved. */ queue: string[]; }
export const useDownloads = create<D>()(persist((): D => ({ done: {}, progress: {}, failed: {}, queue: [] }), { name: 'downloads', version: 1, storage, partialize: (s) => ({ done: s.done, progress: {}, failed: {}, queue: [] }) }));
export const keyFor = (reciter: string, surah: number) => `${reciter}/${surah}`;
export const isKept = (reciter: string, surah: number) => !!useDownloads.getState().done[keyFor(reciter, surah)];
export const mark = (key: string, p: number | undefined, err?: string) => useDownloads.setState((s) => { const progress = { ...s.progress }; const failed = { ...s.failed }; delete failed[key]; if (p === undefined) delete progress[key]; else progress[key] = p; if (err) failed[key] = err; return { progress, failed }; });
export const finished = (key: string, bytes: number) => { useDownloads.setState((s) => ({ done: { ...s.done, [key]: bytes } })); mark(key, undefined); };
export const forget = (key: string) => useDownloads.setState((s) => { const done = { ...s.done }; delete done[key]; return { done }; });
/** The surahs of a reciter that are not on this device yet. */
export const missing = (reciter: string) => { const r = findReciter(reciter); return SURAHS.map((s) => s.n).filter((n) => (!r.surahs || r.surahs.includes(n)) && !isKept(reciter, n)); };
let running = false;
/** Saves every surah of a reciter, one after another. Stops when asked, and carries on from there next time. */
export async function keepAll(reciter: string, one: (reciter: string, surah: number) => Promise<void>) {
  const add = missing(reciter).map((n) => keyFor(reciter, n)); useDownloads.setState((s) => ({ queue: [...new Set([...s.queue, ...add])] })); if (running) return; running = true;
  try { let bad = 0; for (;;) { const k = useDownloads.getState().queue[0]; if (!k) break; const cut = k.lastIndexOf('/'); await one(k.slice(0, cut), Number(k.slice(cut + 1))); bad = useDownloads.getState().failed[k] ? bad + 1 : 0; useDownloads.setState((s) => ({ queue: s.queue.filter((x) => x !== k) })); if (bad >= 3) { useDownloads.setState({ queue: [] }); break; } } } finally { running = false; }
}
export const stopAll = () => useDownloads.setState({ queue: [] });
