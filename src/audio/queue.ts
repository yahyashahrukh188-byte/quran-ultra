import type { Segment } from '../data/quranCom';

/** One item in the player. `ayah` is null for the basmalah read before a surah. */
export interface Track { ayah: number | null; surah: number; reciter: string; uri: string; segments: Segment[] }

/** Repeats are laid out in the queue itself, so they stay gapless and keep working with the screen off. */
export function withRepeats(tracks: Track[], each: number, whole: number): Track[] {
  const once = tracks.flatMap((t) => (t.ayah === null ? [t] : Array.from({ length: Math.max(1, each) }, () => t)));
  return Array.from({ length: Math.max(1, whole) }, () => once).flat();
}
/** The word being recited at `ms`, held through the short silence that follows it. -1 when there is no timing. */
export function wordAt(segments: Segment[], ms: number): number {
  let word = -1;
  for (const s of segments) { if (s[2] > ms) break; word = s[0]; }
  return word;
}
export const wordRangeAt = (segments: Segment[], ms: number): [number, number] | null => {
  let r: [number, number] | null = null;
  for (const s of segments) { if (s[2] > ms) break; r = [s[0], s[1]]; }
  return r;
};
