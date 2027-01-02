import { take } from './pack';
const q = take<{ ayahs: string[]; plain: string[]; surahs: (string | number)[][] }>('quran');
const l = take<Record<'wordStarts' | 'pageStarts' | 'lineStarts' | 'lineEm' | 'juz' | 'hizb' | 'rub' | 'sajdah', number[]>>('layout');

export interface Surah { n: number; ar: string; name: string; meaning: string; makki: boolean; count: number; first: number; basmalah: boolean }
export interface Ref { surah: number; ayah: number }

/** An ayah is addressed everywhere by its index, 0 to 6235, in mushaf order. */
export const AYAH_COUNT = 6236;
export const PAGE_COUNT = 604;
export const AYAHS = q.ayahs as string[];
/** Everyday spelling without marks. For matching only, never shown as Quran text. */
export const PLAIN = q.plain as string[];
export const SURAHS: Surah[] = (q.surahs as (string | number)[][]).map((s, i) => ({
  n: i + 1, ar: s[0] as string, name: s[1] as string, meaning: s[2] as string,
  makki: s[3] === 1, count: s[4] as number, first: s[5] as number, basmalah: s[6] === 1,
}));
export const BASMALAH = AYAHS[0];

const { wordStarts, pageStarts, lineStarts, lineEm, juz, hizb, rub, sajdah } = l;
export const JUZ = juz; export const HIZB = hizb; export const RUB = rub; export const SAJDAH = new Set(sajdah);

/** Index of the last entry that is <= x. */
export function floorIndex(a: readonly number[], x: number): number {
  let lo = 0, hi = a.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= x) lo = m; else hi = m - 1; }
  return lo;
}
const SURAH_FIRST = SURAHS.map((s) => s.first);
export const surahOf = (i: number): Surah => SURAHS[floorIndex(SURAH_FIRST, i)];
export const refOf = (i: number): Ref => { const s = surahOf(i); return { surah: s.n, ayah: i - s.first + 1 }; };
export const keyOf = (i: number): string => { const r = refOf(i); return `${r.surah}:${r.ayah}`; };
export const indexOf = (surah: number, ayah: number): number | null => {
  const s = SURAHS[surah - 1];
  return s && Number.isInteger(ayah) && ayah >= 1 && ayah <= s.count ? s.first + ayah - 1 : null;
};
export const indexOfKey = (key: string): number | null => { const [s, a] = key.split(':').map(Number); return indexOf(s, a); };
export const wordsOf = (i: number): string[] => AYAHS[i].split(' ');
export const wordCount = (i: number): number => wordStarts[i + 1] - wordStarts[i];
export const pageOf = (i: number): number => floorIndex(pageStarts, wordStarts[i]) + 1;
export const juzOf = (i: number): number => floorIndex(juz, i) + 1;
export const hizbOf = (i: number): number => floorIndex(hizb, i) + 1;
/** First ayah that begins on the page, or the one running onto it. */
export const firstAyahOfPage = (p: number): number => {
  const w = pageStarts[p - 1]; const i = floorIndex(wordStarts, w);
  return wordStarts[i] === w || i + 1 >= AYAH_COUNT || pageOf(i + 1) !== p ? i : i + 1;
};

const AN = '٠١٢٣٤٥٦٧٨٩';
export const arabicNumber = (n: number) => String(n).replace(/\d/g, (d) => AN[+d]);
/** The end-of-ayah sign with its number; the King Fahd font draws them as one ornament. */
export const ayahMark = (n: number) => '\u06DD' + arabicNumber(n);

export type MushafWord = { ayah: number; word: number; text: string; end?: number };
export type MushafLine =
  | { kind: 'header'; surah: number }
  | { kind: 'basmalah' }
  | { kind: 'text'; words: MushafWord[]; em: number; centered: boolean };

/** Where the lines and pages begin, counted in words from the start of the Quran. */
export const lineStartsOf = (): readonly number[] => lineStarts; export const pageStart = (page: number): number => pageStarts[page - 1];
const cache = new Map<number, MushafLine[]>();
/** The lines of a page exactly as the Madinah mushaf breaks them. */
export function pageLines(page: number): MushafLine[] {
  const hit = cache.get(page); if (hit) return hit;
  const from = pageStarts[page - 1];
  const to = page < PAGE_COUNT ? pageStarts[page] : wordStarts[AYAH_COUNT];
  const out: MushafLine[] = [];
  for (let li = floorIndex(lineStarts, from); li < lineStarts.length && lineStarts[li] < to; li++) {
    const a = lineStarts[li]; const b = li + 1 < lineStarts.length ? lineStarts[li + 1] : to;
    let ay = floorIndex(wordStarts, a);
    if (wordStarts[ay] === a) {
      const s = surahOf(ay);
      if (s.first === ay) { out.push({ kind: 'header', surah: s.n }); if (s.basmalah) out.push({ kind: 'basmalah' }); }
    }
    const words: MushafWord[] = []; let toks = wordsOf(ay);
    for (let w = a; w < b; w++) {
      while (w >= wordStarts[ay + 1]) { ay++; toks = wordsOf(ay); }
      const word = w - wordStarts[ay]; const last = w === wordStarts[ay + 1] - 1;
      words.push({ ayah: ay, word, text: toks[word], end: last ? refOf(ay).ayah : undefined });
    }
    const em = lineEm[li] / 100;
    out.push({ kind: 'text', words, em, centered: em < 11 || page <= 2 });
  }
  if (cache.size > 40) cache.delete(cache.keys().next().value as number);
  cache.set(page, out);
  return out;
}

/** Understands "2:255", "al kahf 10", "page 50", "juz 3", "hizb 12", "36". */
export function parseReference(input: string): { ayah: number; label: string } | null {
  const t = input.trim().toLowerCase();
  let m = t.match(/^(\d{1,3})\s*[:. ]\s*(\d{1,3})$/);
  if (m) { const i = indexOf(+m[1], +m[2]); return i === null ? null : { ayah: i, label: `${SURAHS[+m[1] - 1].name} ${m[1]}:${m[2]}` }; }
  m = t.match(/^(page|p|juz|para|hizb)\s*(\d{1,3})$/);
  if (m) {
    const n = +m[2];
    if ((m[1] === 'page' || m[1] === 'p') && n >= 1 && n <= 604) return { ayah: firstAyahOfPage(n), label: `Page ${n}` };
    if ((m[1] === 'juz' || m[1] === 'para') && n >= 1 && n <= 30) return { ayah: juz[n - 1], label: `Juz ${n}` };
    if (m[1] === 'hizb' && n >= 1 && n <= 60) return { ayah: hizb[n - 1], label: `Hizb ${n}` };
    return null;
  }
  m = t.match(/^(\d{1,3})$/);
  if (m && +m[1] >= 1 && +m[1] <= 114) return { ayah: SURAHS[+m[1] - 1].first, label: SURAHS[+m[1] - 1].name };
  m = t.match(/^(.*?[a-z].*?)\s+(\d{1,3})$/);
  if (m) { const s = matchSurahs(m[1])[0]; const i = s && indexOf(s.n, +m[2]); if (s && i !== null && i !== undefined) return { ayah: i, label: `${s.name} ${s.n}:${m[2]}` }; }
  return null;
}

const latin = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f‘’ʿʾ'`-]/g, '').toLowerCase()
  .replace(/\b(al|an|ar|as|ash|at|az|ad|adh)\s*/g, '').replace(/([a-z])\1+/g, '$1').replace(/ee|i/g, 'i').replace(/oo|u/g, 'u').replace(/[^a-z\u0600-\u06ff]/g, '');
const SURAH_KEYS = SURAHS.map((s) => ({ s, k: latin(s.name.replace(/^(al|an|ar|as|ash|at|aṭ|aẓ|az|aḍ|ad|adh|aṣ|āl)-/i, '')), m: s.meaning.toLowerCase(), a: foldArabic(s.ar) }));
export function matchSurahs(input: string): Surah[] {
  const k = latin(input); const a = foldArabic(input); const m = input.trim().toLowerCase();
  if (!k && !a) return [];
  const score = (x: (typeof SURAH_KEYS)[number]) =>
    (a && x.a.startsWith(a)) || (k && x.k === k) ? 3 : k.length > 1 && x.k.startsWith(k) ? 2 : (k.length > 2 && x.k.includes(k)) || (m.length > 2 && x.m.includes(m)) ? 1 : 0;
  return SURAH_KEYS.map((x) => ({ x, v: score(x) })).filter((r) => r.v > 0).sort((p, r) => r.v - p.v || p.x.s.n - r.x.s.n).map((r) => r.x.s);
}

/** Letters only, with the forms people type interchangeably unified. */
export function foldArabic(t: string): string {
  return t.normalize('NFC').replace(/[\p{Mn}\p{Me}\p{Lm}\p{Sk}\p{So}\p{Cf}]/gu, '').replace(/[أإآٱ]/g, 'ا').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و').replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064a ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^ال(?=.{2})/, (x) => x);
}
