import { F } from '../design/theme';
let known: boolean | null = null;
/** Older versions of Safari shape each coloured piece on its own, which breaks a word apart. Measured once: joined letters are narrower than separate ones. */
export function cutsLetters(): boolean {
  if (known !== null) return known; if (typeof document === 'undefined' || !document.body) return false; const ready = document.fonts?.check?.(`40px ${F.quran}`) ?? true;
  const wide = (html: string) => { const e = document.createElement('span'); e.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:80px ${F.quran}`; e.innerHTML = html; document.body.append(e); const w = e.getBoundingClientRect().width; e.remove(); return w; };
  const cut = Math.abs(wide('ببب') - wide('ب<span style="color:#fff">ب</span>ب')) > 2; if (ready) known = cut; return cut;
}
