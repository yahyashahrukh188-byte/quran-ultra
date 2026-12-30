import { Directory, File, Paths } from 'expo-file-system';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from '../state/storage';
import { SURAHS } from '../data/quran';
import { useSettings } from '../state/settings';
import { findReciter, surahFile } from './catalogue';
import { fileName } from './reciters';
import { sourcesFor } from './sources';

interface D { done: Record<string, number>; progress: Record<string, number>; failed: Record<string, string> }
export const useDownloads = create<D>()(persist((): D => ({ done: {}, progress: {}, failed: {} }), { name: 'downloads', version: 1, storage, partialize: (s) => ({ done: s.done, progress: {}, failed: {} }) }));
const dirOf = (reciter: string) => new Directory(Paths.document, 'recitations', reciter.replace(/[^a-z0-9-]/gi, '_'));
const whole = (surah: number) => `${String(surah).padStart(3, '0')}.mp3`;
/** The whole-surah file of an MP3Quran recitation, when it has been downloaded. */
export const localSurah = (reciter: string, surah: number): string | null => { if (!useDownloads.getState().done[keyFor(reciter, surah)]) return null; const f = new File(dirOf(reciter), whole(surah)); return f.exists ? f.uri : null; };
export const keyFor = (reciter: string, surah: number) => `${reciter}/${surah}`;
export const localUri = (reciter: string, surah: number, ayah: number): string | null => {
  if (!useDownloads.getState().done[keyFor(reciter, surah)]) return null;
  const f = new File(dirOf(reciter), fileName(surah, ayah)); return f.exists ? f.uri : null;
};
export async function downloadSurah(reciter: string, surah: number) {
  const key = keyFor(reciter, surah); const st = useDownloads.getState(); if (st.progress[key] !== undefined || st.done[key]) return;
  const mark = (p: number | undefined, err?: string) => useDownloads.setState((s) => {
    const progress = { ...s.progress }; const failed = { ...s.failed }; delete failed[key]; if (p === undefined) delete progress[key]; else progress[key] = p; if (err) failed[key] = err; return { progress, failed };
  });
  mark(0);
  try {
    const dir = dirOf(reciter); if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const r = findReciter(reciter);
    if (r.mq) {
      const { url } = await surahFile(r.mq, surah, useSettings.getState().highQuality); const tmp = new File(dir, `${whole(surah)}.part`); if (tmp.exists) tmp.delete();
      await File.downloadFileAsync(url, tmp, { onProgress: (p) => mark(p.totalBytes > 0 ? p.bytesWritten / p.totalBytes : 0) }); const f = new File(dir, whole(surah)); if (f.exists) f.delete(); if (!new File(tmp.uri).size) throw new Error('The file arrived empty.'); await tmp.move(f);
      useDownloads.setState((s) => ({ done: { ...s.done, [key]: new File(dir, whole(surah)).size ?? 0 } })); mark(undefined); return;
    }
    const list = await sourcesFor(reciter, surah); let bytes = 0; let next = 0; let done = 0;
    const worker = async () => {
      while (next < list.length) {
        const n = next++; const f = new File(dir, fileName(surah, n + 1));
        if (!f.exists || f.size === 0) {
          const tmp = new File(dir, `${fileName(surah, n + 1)}.part`); if (tmp.exists) tmp.delete();
          await File.downloadFileAsync(list[n].url, tmp); if (new File(tmp.uri).size === 0) throw new Error('A file arrived empty.');
          await tmp.move(f);
        }
        bytes += new File(dir, fileName(surah, n + 1)).size ?? 0; mark(++done / list.length);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    if (done !== SURAHS[surah - 1].count) throw new Error('Some ayahs did not download.');
    useDownloads.setState((s) => ({ done: { ...s.done, [key]: bytes } })); mark(undefined);
  } catch (e) { mark(undefined, e instanceof Error ? e.message : 'The download stopped.'); }
}
export function deleteSurah(reciter: string, surah: number) {
  const one = new File(dirOf(reciter), whole(surah)); if (one.exists) one.delete();
  for (let a = 1; a <= SURAHS[surah - 1].count; a++) { const f = new File(dirOf(reciter), fileName(surah, a)); if (f.exists) f.delete(); }
  useDownloads.setState((s) => { const done = { ...s.done }; delete done[keyFor(reciter, surah)]; return { done }; });
}
