import { AYAH_COUNT, PLAIN, foldArabic } from './quran';
import { fetchPack, have, take } from './pack';
import { loadTranslation, translationSync } from './translations';

export interface Hit { ayah: number; score: number; words?: string[] }

const STOP = new Set('a an the of to in and or is are was were be been it its that this these those for on at by with from as he she they them his her their who whom which what when where how why do does did not no nor but if then so we you i me my your our us him will shall would should can could may might have has had there here than into upon unto about quran verse verses ayah ayahs say says said tell meaning mean explain does make making made being been after before get getting feel feeling find thing things someone something people person way ways when while during through very much many more most also just like want need want help show give me ayat verses quranic islam islamic'.split(' '));
export const tokens = (t: string) => (t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z]+/g) ?? []);

/** Exact text search in Arabic (any spelling, marks optional) or in the given translations. */
export function searchText(query: string, translations: string[], limit = 200): Hit[] {
  const ar = foldArabic(query);
  if (ar.length >= 2) {
    if (!foldedPlain) foldedPlain = PLAIN.map((p) => ` ${foldArabic(p)} `);
    const out: Hit[] = [];
    for (let i = 0; i < AYAH_COUNT && out.length < limit; i++) { const p = foldedPlain[i].indexOf(ar); if (p >= 0) out.push({ ayah: i, score: foldedPlain[i][p - 1] === ' ' ? 2 : 1 }); }
    return out.sort((a, b) => b.score - a.score || a.ayah - b.ayah);
  }
  const q = tokens(query).join(' '); if (q.length < 3) return [];
  const terms = q.split(' '); const out: Hit[] = [];
  for (const id of translations) {
    const text = translationSync(id); if (!text) continue;
    const hay = normalised(id, text);
    for (let i = 0; i < AYAH_COUNT; i++) {
      const h = hay[i]; if (!terms.every((t) => h.includes(` ${t}`))) continue;
      out.push({ ayah: i, score: h.includes(` ${q} `) ? 3 : h.includes(q) ? 2 : 1, words: terms });
    }
    if (out.length) break;
  }
  return out.sort((a, b) => b.score - a.score || a.ayah - b.ayah).slice(0, limit);
}
let foldedPlain: string[] | null = null;
const normal = new Map<string, string[]>();
const normalised = (id: string, text: string[]) => { let n = normal.get(id); if (!n) { n = text.map((t) => ` ${tokens(t).join(' ')} `); normal.set(id, n); } return n; };

// ---- meaning search, entirely on the device ---------------------------------------------------
interface Model { dims: number; ix: Map<string, number>; vocab: string[]; idf: number[]; words: Float32Array; ayahs: Float32Array; post: Map<number, number[]>; len: Float32Array }
let model: Model | null = null;
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function decode(b64: string, dims: number): Float32Array {
  const map = new Uint8Array(128); for (let i = 0; i < 64; i++) map[B64.charCodeAt(i)] = i;
  const n = Math.floor((b64.replace(/=+$/, '').length * 3) / 4); const out = new Float32Array(n);
  for (let i = 0, o = 0; o < n; i += 4) {
    const v = (map[b64.charCodeAt(i)] << 18) | (map[b64.charCodeAt(i + 1)] << 12) | ((map[b64.charCodeAt(i + 2)] | 0) << 6) | (map[b64.charCodeAt(i + 3)] | 0);
    for (const s of [16, 8, 0]) if (o < n) out[o++] = (((v >> s) & 255) << 24) >> 24;
  }
  for (let r = 0; r < out.length; r += dims) { let s = 0; for (let d = 0; d < dims; d++) s += out[r + d] ** 2; s = Math.sqrt(s) || 1; for (let d = 0; d < dims; d++) out[r + d] /= s; }
  return out;
}
function load(): Model {
  if (model) return model;
  const s = take<{ dims: number; vocab: string; idf: number[]; words: string; ayahs: string }>('semantic');
  const vocab = s.vocab.split(' '); const ix = new Map(vocab.map((w, i) => [w, i]));
  const post = new Map<number, number[]>(); const len = new Float32Array(AYAH_COUNT);
  const sources = ['hilali', 'sahih'].map((id) => translationSync(id)!);
  for (let i = 0; i < AYAH_COUNT; i++) {
    const seen = new Set<number>();
    for (const src of sources) for (const t of tokens(src[i])) { const v = ix.get(t); if (v !== undefined) seen.add(v); }
    len[i] = seen.size; for (const v of seen) { const p = post.get(v); if (p) p.push(i); else post.set(v, [i]); }
  }
  return (model = { dims: s.dims, ix, vocab, idf: s.idf, words: decode(s.words, s.dims), ayahs: decode(s.ayahs, s.dims), post, len });
}
/** Search needs two translations and the meaning table; on the web they may still be on their way. */
export const searchReady = async () => { await Promise.all([fetchPack('semantic'), loadTranslation('hilali'), loadTranslation('sahih')]); };
const able = () => !!model || (have('semantic') && !!translationSync('hilali') && !!translationSync('sahih'));

const dot = (a: Float32Array, ai: number, b: Float32Array, bi: number, n: number) => { let s = 0; for (let d = 0; d < n; d++) s += a[ai + d] * b[bi + d]; return s; };

/**
 * Ranks ayahs by closeness of meaning. Two signals are blended: how near the whole ayah sits to the query, and how
 * well each query word (or a near synonym of it) is covered by the translations.
 */
export function searchMeaning(query: string, limit = 30): Hit[] {
  if (!able()) return []; const m = load(); const D = m.dims;
  const terms = [...new Set(tokens(query))].filter((t) => !STOP.has(t)).map((t) => m.ix.get(t) ?? m.ix.get(t.replace(/(ies)$/, 'y').replace(/(ing|ness|ed|es|s)$/, ''))).filter((v): v is number => v !== undefined);
  if (!terms.length) return [];
  const q = new Float32Array(D);
  for (const t of terms) for (let d = 0; d < D; d++) q[d] += m.words[t * D + d] * m.idf[t];
  let n = 0; for (let d = 0; d < D; d++) n += q[d] ** 2; n = Math.sqrt(n) || 1; for (let d = 0; d < D; d++) q[d] /= n;
  const cover = new Float32Array(AYAH_COUNT); let weight = 0;
  for (const t of terms) {
    const near: [number, number][] = [];
    for (let v = 0; v < m.vocab.length; v++) { if (!m.post.has(v)) continue; const s = v === t ? 1 : dot(m.words, v * D, m.words, t * D, D); if (s > 0.62) near.push([v, s]); }
    near.sort((a, b) => b[1] - a[1]);
    const best = new Float32Array(AYAH_COUNT);
    for (const [v, s] of near.slice(0, 24)) for (const i of m.post.get(v)!) if (s ** 3 > best[i]) best[i] = s ** 3;
    weight += m.idf[t]; for (let i = 0; i < AYAH_COUNT; i++) cover[i] += best[i] * m.idf[t];
  }
  const hits: Hit[] = [];
  for (let i = 0; i < AYAH_COUNT; i++) hits.push({ ayah: i, score: 0.45 * dot(m.ayahs, i * D, q, 0, D) + 0.6 * (cover[i] / weight) - 0.0009 * m.len[i] });
  return hits.sort((a, b) => b.score - a.score).slice(0, limit).filter((h) => h.score > 0.3);
}

/** Ayahs whose meaning sits closest to a given one. */
export function relatedAyahs(ayah: number, limit = 8): Hit[] {
  if (!able()) return []; const m = load(); const D = m.dims; const hits: Hit[] = [];
  for (let i = 0; i < AYAH_COUNT; i++) if (Math.abs(i - ayah) > 1) hits.push({ ayah: i, score: dot(m.ayahs, i * D, m.ayahs, ayah * D, D) });
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
