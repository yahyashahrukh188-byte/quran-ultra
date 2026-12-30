import { floorIndex } from './quran';
export interface RootHit { ayah: number; word: number }
export interface RootEntry { root: string; count: number; forms: { lemma: string; hits: RootHit[] }[] }

let raw: Record<string, Record<string, number[]>> | null = null;
let byWord: Map<number, string> | null = null;
const data = () => (raw ??= require('../../assets/data/roots.json') as Record<string, Record<string, number[]>>);

export const allRoots = () => Object.keys(data());
export function rootEntry(root: string): RootEntry | null {
  const d = data()[root]; if (!d) return null;
  const forms = Object.entries(d).map(([lemma, flat]) => {
    const hits: RootHit[] = [];
    for (let i = 0; i < flat.length; i += 2) hits.push({ ayah: flat[i], word: flat[i + 1] });
    return { lemma, hits };
  }).sort((a, b) => b.hits.length - a.hits.length);
  return { root, count: forms.reduce((n, f) => n + f.hits.length, 0), forms };
}
/** Root of a word, when the corpus gives one. */
export function rootOf(ayah: number, word: number): string | null {
  if (!byWord) {
    byWord = new Map();
    for (const [root, lemmas] of Object.entries(data())) for (const flat of Object.values(lemmas))
      for (let i = 0; i < flat.length; i += 2) if (flat[i + 1] >= 0) byWord.set(flat[i] * 200 + flat[i + 1], root);
  }
  return byWord.get(ayah * 200 + word) ?? null;
}
export const spaced = (root: string) => root.split('').join(' ');
/** For use inside a Latin sentence: isolated, so the text around it keeps its order. */
export const inline = (root: string) => `\u2068${spaced(root)}\u2069`;
export const unique = (hits: RootHit[]) => { const out: number[] = []; for (const h of hits) if (out[out.length - 1] !== h.ayah && out[floorIndex(out.length ? out : [-1], h.ayah)] !== h.ayah) out.push(h.ayah); return out.sort((a, b) => a - b); };
