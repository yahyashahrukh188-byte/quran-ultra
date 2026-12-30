import { AYAHS, foldArabic, indexOf } from '../data/quran';

export type Piece = { kind: 'text'; text: string } | { kind: 'ayah'; ayah: number; to?: number } | { kind: 'withheld' };
let corpus: string | null = null;
/** Vowel letters are folded away too: Uthmani and everyday spelling differ mostly in how they write long vowels. */
const skeleton = (t: string) => foldArabic(t).replace(/[اويىء]/g, '').replace(/ /g, '');
const quran = () => (corpus ??= AYAHS.map(skeleton).join(''));
export const isQuran = (arabic: string) => { const s = skeleton(arabic); return s.length >= 4 && quran().includes(s); };

const REF = /\[\[(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?\]\]/g;
/**
 * Turns an answer into pieces the app can trust. References become cards filled from the app's own Quran text, never
 * from the model. References that do not exist are dropped, and any long Arabic passage that is not found in the
 * Quran is withheld instead of being shown as if it were scripture.
 */
export function verify(answer: string): Piece[] {
  const out: Piece[] = []; let at = 0;
  const text = (t: string) => {
    let i = 0;
    for (const m of t.matchAll(/[\u0600-\u06ff][\u0600-\u06ff\s،؛]*[\u0600-\u06ff]/g)) {
      if (m[0].trim().split(/\s+/).length < 5 || isQuran(m[0])) continue;
      if (m.index > i) out.push({ kind: 'text', text: t.slice(i, m.index) }); out.push({ kind: 'withheld' }); i = m.index + m[0].length;
    }
    if (i < t.length) out.push({ kind: 'text', text: t.slice(i) });
  };
  for (const m of answer.matchAll(REF)) {
    text(answer.slice(at, m.index)); at = m.index + m[0].length;
    const a = indexOf(+m[1], +m[2]); if (a === null) continue; const b = m[3] ? indexOf(+m[1], +m[3]) : null;
    out.push(b !== null && b > a ? { kind: 'ayah', ayah: a, to: Math.min(b, a + 9) } : { kind: 'ayah', ayah: a });
  }
  text(answer.slice(at)); return out.filter((p) => p.kind !== 'text' || p.text.trim());
}
