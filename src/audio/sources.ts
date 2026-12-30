import { SURAHS } from '../data/quran';
import { PREVIEW, PREVIEW_NOTE, chapterAudio, type AyahAudio } from '../data/quranCom';
import { useSettings } from '../state/settings';
import { everyAyahUrl } from './reciters';
import { findReciter as reciterById } from './catalogue';

/** Audio for every ayah of a surah. Word timings are only present where the publisher provides them. */
export async function sourcesFor(reciter: string, surah: number): Promise<AyahAudio[]> {
  const r = reciterById(reciter);
  if (r.timed) return chapterAudio(r.timed, surah);
  if (PREVIEW) throw new Error(PREVIEW_NOTE);
  const high = useSettings.getState().highQuality;
  return Array.from({ length: SURAHS[surah - 1].count }, (_, i) => ({ url: everyAyahUrl(r, surah, i + 1, high), segments: [] }));
}
