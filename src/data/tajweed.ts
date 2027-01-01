import { AYAHS, BASMALAH } from './quran';
/** Four families, as in the printed colour-coded mushafs: grey is not pronounced, green is nasal, blue bounces, and the warm colours are held longer. */
export type Family = 'silent' | 'nasal' | 'bounce' | 'six' | 'five' | 'stop';
export const COLOURS: Record<Family, { dark: string; light: string; name: string; note: string }> = {
  six: { dark: '#FF5247', light: '#A80F0F', name: 'Hold for 6', note: 'Always six counts.' },
  five: { dark: '#FF8FB0', light: '#CF1F5C', name: 'Hold for 4 or 5', note: 'A long vowel that meets a hamzah.' },
  stop: { dark: '#FFB24D', light: '#B35300', name: 'Hold for 2, 4 or 6', note: 'Only when you stop at the end of the ayah.' },
  nasal: { dark: '#4FD98A', light: '#0D7A3A', name: 'Nasal sound', note: 'Ghunnah, from the nose, for two counts.' },
  bounce: { dark: '#5CBBFF', light: '#0A66B8', name: 'Slight bounce', note: 'Qalqalah, on ق ط ب ج د.' },
  silent: { dark: '#8B9490', light: '#87857E', name: 'Not pronounced', note: 'Written, but passed over when reading on.' },
};
export interface TajweedRule { id: string; name: string; note: string; /** Without one, the rule is explained but no letter changes colour. */ family?: Family }
export const RULES: TajweedRule[] = [
  { id: 'maddLazim', name: 'Necessary madd', note: 'A long vowel before a letter with shaddah or sukūn, held for six counts.', family: 'six' },
  { id: 'maddMuttasil', name: 'Connected madd', note: 'A long vowel before a hamzah in the same word, held for four or five counts.', family: 'five' },
  { id: 'maddMunfasil', name: 'Separated madd', note: 'A long vowel before a hamzah that begins the next word, held for four or five counts in the usual way of reciting.', family: 'five' },
  { id: 'maddArid', name: 'Madd at a stop', note: 'A long vowel before the last letter of the ayah. When you stop there, hold it for two, four or six counts, and keep to one length.', family: 'stop' },
  { id: 'ghunnah', name: 'Ghunnah', note: 'A nūn or mīm with shaddah, held in the nose for two counts.', family: 'nasal' },
  { id: 'idgham', name: 'Idghām with ghunnah', note: 'A silent nūn, mīm or a tanwīn melts into the next letter, which is held in the nose.', family: 'nasal' },
  { id: 'ikhfa', name: 'Ikhfāʾ', note: 'The nūn, tanwīn or mīm is half hidden: a light nasal sound, ready for the next letter.', family: 'nasal' },
  { id: 'iqlab', name: 'Iqlāb', note: 'Before bāʾ, the nūn or tanwīn is read as a hidden mīm, with a nasal sound.', family: 'nasal' },
  { id: 'qalqalah', name: 'Qalqalah', note: 'A slight bounce on ق ط ب ج د when they carry sukūn, and stronger when you stop on one at the end of an ayah.', family: 'bounce' },
  { id: 'merged', name: 'Merged letter', note: 'The letter is not heard on its own. It is read as the letter after it, which carries the shaddah.', family: 'silent' },
  { id: 'silent', name: 'Silent letter', note: 'It is written but not read when you carry on: the joining alif, the lām before a sun letter, and letters under a small circle.', family: 'silent' },
  { id: 'idghamNo', name: 'Idghām without ghunnah', note: 'The tanwīn melts fully into lām or rāʾ, with no nasal sound.' },
];
const at = Object.fromEntries(RULES.map((r, i) => [r.id, i])) as Record<string, number>;
const SHADDA = '\u0651', SUKUN = '\u06E1', MADDAH = '\u0653', DAGGER = '\u0670';
const OPEN = /[\u08F0-\u08F2]/, MEEM = /[\u06E2\u06ED]/, STOPS = /[\u06D6-\u06DB\u06DC]/g, HAMZA = /[ءأإؤئ\u0654\u0655]/, SAY = /[\u064B-\u0652\u0670\u06E1\u08F0-\u08F2\u06E0\u0653]/;
interface Letter { c: string; /** The signs it carries, without the pause marks. */ m: string; a: number; b: number; w: number }
export function lettersOf(text: string): Letter[] {
  const out: Letter[] = []; let w = 0;
  for (let i = 0; i < text.length; i++) { const ch = text[i]; if (ch === ' ') { w++; continue; } if (/[\u0621-\u064A\u0671\u06E5\u06E6]/.test(ch)) out.push({ c: ch, m: '', a: i, b: i + 1, w }); else if (/\p{M}/u.test(ch) && out.length && out[out.length - 1].b === i) { const l = out[out.length - 1]; l.m += ch; l.b = i + 1; } }
  for (const l of out) l.m = l.m.replace(STOPS, ''); return out;
}
/** Reads the rules out of the Uthmani spelling itself, whose signs already say how each letter meets the next. */
export function tajweedOf(text: string): [number, number, number][] {
  const L = lettersOf(text); const mark = new Map<number, number>(); const put = (i: number, r: string) => { if (!mark.has(i)) mark.set(i, at[r]); }; const has = (i: number, s: string) => !!L[i]?.m.includes(s); const bare = (i: number) => !!L[i] && !SAY.test(L[i].m) && !MEEM.test(L[i].m) && !HAMZA.test(L[i].m); const firstOf = (i: number) => i === 0 || L[i - 1].w !== L[i].w;
  const nasal = (from: number, i: number, tan: boolean) => { const n = L[i]; if (!n) return; if ('ينمو'.includes(n.c)) { put(i, 'idgham'); if (!tan) put(from, 'merged'); } else if ('لر'.includes(n.c)) put(tan ? i : from, tan ? 'idghamNo' : 'merged'); else put(from, 'ikhfa'); };
  L.forEach((l, i) => {
    const n = L[i + 1];
    if (l.c === 'ٱ') { if (i) put(i, 'silent'); return; }
    if (l.m.includes('\u0652') || l.m.includes('\u06E0')) { put(i, 'silent'); return; }
    if (MEEM.test(l.m)) { put(i, 'iqlab'); return; }
    if ('نم'.includes(l.c) && l.m.includes(SHADDA) && OPEN.test(l.m)) put(i, 'ghunnah');
    if (OPEN.test(l.m)) { let k = i + 1; while (L[k] && L[k].w === l.w) k++; nasal(i, k, true); return; }
    if (l.m.includes(MADDAH)) { const r = madd(L, i); if (r) put(i, r); return; }
    if ((l.c === 'ن' || l.c === 'م') && l.m.includes(SHADDA)) { put(i, 'ghunnah'); return; }
    if (l.c === 'ن' && bare(i) && n) { nasal(i, i + 1, false); return; }
    if (l.c === 'م' && bare(i) && n) { if (n.c === 'ب') put(i, 'ikhfa'); else if (n.c === 'م' && n.m.includes(SHADDA)) { put(i, 'merged'); put(i + 1, 'idgham'); } return; }
    if ('قطبجد'.includes(l.c) && l.m.includes(SUKUN)) { put(i, 'qalqalah'); return; }
    if (bare(i) && n?.m.includes(SHADDA) && !'اىويآـۥۦ'.includes(l.c) && !(l.c === 'ل' && n.c === 'ل' && l.w === n.w)) put(i, l.c === 'ل' && l.w === n.w && !firstOf(i) ? 'silent' : 'merged');
  });
  // Stopping at the end of the ayah.
  let e = L.length - 1; while (e > 0 && 'ۥۦ'.includes(L[e].c)) e--; const z = L[e];
  if (z && !/^[اىٱ]$/.test(z.c) && !z.m.includes(MADDAH) && !/[\u064B\u08F0]/.test(z.m)) {
    if ('قطبجد'.includes(z.c)) mark.set(e, at.qalqalah);
    const p = L[e - 1]; if (p && p.w === z.w && !HAMZA.test(z.c) && !mark.has(e - 1)) { const long = ('اىوي'.includes(p.c) && bare(e - 1)) || p.m.includes(DAGGER); const soft = 'وي'.includes(p.c) && p.m.includes(SUKUN); const vowel = /[وي]/.test(z.c) && bare(e) && !z.m; if ((long || soft) && !vowel) put(e - 1, 'maddArid'); }
  }
  return [...mark].sort((x, y) => x[0] - y[0]).map(([i, r]) => [L[i].a, L[i].b, r]);
}
const ALONE = new Set(['الٓمٓ', 'الٓمٓصٓ', 'الٓر', 'الٓمٓر', 'كٓهيعٓصٓ', 'طسٓمٓ', 'طسٓ', 'يسٓ', 'صٓ', 'حمٓ', 'عٓسٓقٓ', 'قٓ', 'نٓ']);
function madd(L: Letter[], i: number): string | null {
  const l = L[i]; const word = L.filter((x) => x.w === l.w).map((x) => x.c + (x.m.includes(MADDAH) ? MADDAH : '')).join(''); if (ALONE.has(word)) return 'maddLazim';
  let k = i + 1; while (L[k]?.w === l.w && L[k].m.includes('\u0652')) k++; const n = L[k]; if (!n || n.w !== l.w) return 'maddMunfasil';
  while (L[k] && L[k].w === l.w && !SAY.test(L[k].m) && !HAMZA.test(L[k].c + L[k].m) && 'لاـ'.includes(L[k].c)) k++;
  // أٓ is a hamzah with its own natural vowel, of two counts, unless a doubled letter follows.
  if (l.c === 'أ' && !L[i + 1].m.includes(SHADDA)) return null;
  const x = L[k] ?? n; if (HAMZA.test(x.c + x.m)) { // "O" and "these" are words of their own, though they are written joined to the next.
    const start = L.findIndex((q) => q.w === l.w); const before = i - start; return (l.c === 'ي' || l.c === 'ه') && l.m.includes(DAGGER) && L.slice(start, i).every((q) => 'وفأ'.includes(q.c)) && before <= 1 ? 'maddMunfasil' : 'maddMuttasil'; }
  return 'maddLazim';
}
const done = new Map<number, [number, number, number][]>();
/** [start, end, rule] character ranges in the displayed text of the ayah. The text itself is never touched. */
export function tajweedSpans(ayah: number): [number, number, number][] { let v = done.get(ayah); if (!v) { v = tajweedOf(AYAHS[ayah]); done.set(ayah, v); } return v; }
let basmalah: [number, number, number][] | null = null; export const basmalahSpans = () => (basmalah ??= tajweedOf(BASMALAH));
/** The families of rules found in one word, with the first letter of the next, where a nasal sound can land. */
export function rulesIn(ayah: number, from: number, to: number): TajweedRule[] { return tajweedSpans(ayah).filter(([a, b]) => b > from && a < to + 2).map(([, , r]) => RULES[r]); }
export const tajweedColour = (rule: number, dark: boolean): string | undefined => { const f = RULES[rule].family; return f && COLOURS[f][dark ? 'dark' : 'light']; };
