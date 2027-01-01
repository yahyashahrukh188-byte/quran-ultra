import type { Segment } from '../data/quranCom';

/**
 * One ayah (or the words before the first) as it will be heard. `from` and `to` are set, in milliseconds, when many
 * clips share one recording of the whole surah; otherwise the clip is a file of its own.
 */
export interface Clip { ayah: number | null; surah: number; reciter: string; uri: string; segments: Segment[]; from?: number; to?: number }

export function withRepeats(clips: Clip[], each: number, whole: number): Clip[] {
  const once = clips.flatMap((t) => (t.ayah === null ? [t] : Array.from({ length: Math.max(1, each) }, () => t)));
  return Array.from({ length: Math.max(1, whole) }, () => once).flat();
}
/** The files the system player needs, and which of them each clip plays from. Clips in a row from one recording share it. */
export function layFiles(clips: Clip[]): { files: string[]; at: number[] } {
  const files: string[] = []; const at: number[] = [];
  clips.forEach((c, i) => { if (!(c.from !== undefined && i > 0 && clips[i - 1].uri === c.uri)) files.push(c.uri); at.push(files.length - 1); });
  return { files, at };
}
/** True when the recording simply runs on from one clip into the next. */
export const flows = (a: Clip, b: Clip | undefined) => !!b && a.from !== undefined && b.uri === a.uri && b.from !== undefined && b.from > a.from && (b.ayah === (a.ayah ?? NaN) + 1 || (a.ayah === null && b.ayah !== null) || (b.from >= a.to! - 1 && b.from - a.to! < 4000));
/** Published timings leave small holes and overlaps between ayahs. Here each one lasts until the next begins, so the recording is never jumped about in. */
export const unbroken = <T extends { from: number; to: number }>(l: readonly T[]): T[] => l.map((a, i) => (l[i + 1] && l[i + 1].from > a.from ? { ...a, to: l[i + 1].from } : a));
/** Which clip is sounding, given the file and the time in it. Looks near the current one first, since repeats look alike. */
export function clipAt(clips: Clip[], at: number[], file: number, ms: number, near: number): number {
  const here = clips[near]; if (at[near] === file && (here.from === undefined || (ms >= here.from - 60 && ms < here.to!))) return near;
  const next = clips[near + 1]; if (next && at[near + 1] === file && (next.from === undefined || (ms >= next.from && ms < next.to!))) return near + 1;
  let best = -1; for (let i = 0; i < clips.length; i++) { if (at[i] !== file) continue; if (clips[i].from === undefined || clips[i].from! <= ms) best = i; else break; }
  return best < 0 ? near : best;
}
export function wordAt(segments: Segment[], ms: number): number { return wordRangeAt(segments, ms)?.[0] ?? -1; }
/** The words being recited at `ms`, held through the short silence that follows them. Null when there is no timing. */
export const wordRangeAt = (segments: Segment[], ms: number): [number, number] | null => {
  let r: [number, number] | null = null; for (const s of segments) { if (s[2] > ms) break; r = [s[0], s[1]]; } return r;
};
/** How long to wait for the listener to repeat an ayah that took `ms` to recite. */
export const gapFor = (ms: number, times: number) => (times > 0 ? Math.max(1500, Math.round(ms * times)) : 0);
