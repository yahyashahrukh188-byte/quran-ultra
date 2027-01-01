import { SURAHS, refOf } from '../data/quran';
import { verify } from './verify';
/** An answer as it is read out. A machine voice never recites the Quran: an ayah is named and its meaning is read instead. */
export function aloud(text: string, meaning: (ayah: number) => string | undefined): string[] {
  return verify(text).flatMap((p) => {
    if (p.kind === 'withheld') return []; if (p.kind === 'text') return [p.text.replace(/\[\[[^\]]*\]\]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|__|`/g, '').replace(/^\s*(#+|[-*•]|\d+\.)\s+/gm, '').replace(/(^|\s)[*_]([^*_\n]+)[*_]/g, '$1$2').replace(/—|–/g, ', ').replace(/\((ﷺ|SAW)\)|ﷺ/g, ', peace be upon him,').trim()].filter(Boolean);
    const to = Math.min(p.to ?? p.ayah, p.ayah + 4); const out: string[] = []; for (let a = p.ayah; a <= to; a++) { const r = refOf(a); const t = meaning(a); out.push(`Surah ${SURAHS[r.surah - 1].name.replace(/[‘’]/g, '')}, ayah ${r.ayah}.${t ? ` ${t.replace(/\s*[[(][^\])]*[\])]/g, '').replace(/\s+([,.;])/g, '$1')}` : ''}`); } return out;
  });
}
