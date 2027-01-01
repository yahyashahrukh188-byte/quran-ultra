import { AYAHS, foldArabic, wordsOf } from './quran';
/** Another ayah with the same run of words. Places count words from the start of each ayah. */
export interface Similar { ayah: number; here: number; there: number; words: number }
let words: string[][] | null = null; let index: Map<string, number[]> | null = null; const N = 3;
function build() { if (index) return; words = AYAHS.map((_, i) => wordsOf(i).map((w) => foldArabic(w).replace(/[^\u0621-\u064a]/g, ''))); index = new Map(); words.forEach((w, a) => { for (let i = 0; i + N <= w.length; i++) { const k = w.slice(i, i + N).join(' '); const l = index!.get(k); if (l) l.push(a * 1000 + i); else index!.set(k, [a * 1000 + i]); } }); }
/** Ayahs that are easily confused with this one, because they share a long run of words but are not the same throughout. Found by comparing the text itself. */
export function similar(ayah: number, limit = 6): Similar[] {
  build(); const w = words![ayah]; const best = new Map<number, Similar>();
  for (let i = 0; i + N <= w.length; i++) for (const p of index!.get(w.slice(i, i + N).join(' ')) ?? []) { const a = Math.floor(p / 1000), j = p % 1000; if (a === ayah) continue; const o = words![a]; if (i && j && w[i - 1] === o[j - 1]) continue; let n = N; while (i + n < w.length && j + n < o.length && w[i + n] === o[j + n]) n++; if (n > (best.get(a)?.words ?? 0)) best.set(a, { ayah: a, here: i, there: j, words: n }); }
  const least = Math.max(4, Math.min(5, Math.ceil(w.length * 0.5))); return [...best.values()].filter((x) => x.words >= least || (x.words >= 3 && x.words >= w.length - 2)).sort((a, b) => b.words - a.words || Math.abs(a.ayah - ayah) - Math.abs(b.ayah - ayah)).slice(0, limit);
}
