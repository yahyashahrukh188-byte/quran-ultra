import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { TextStyle } from 'react-native';
import { baseUrl } from '../data/pack.web';
import { fetchPack, have, take } from '../data/pack';
import { PAGE_COUNT, pageOf, wordCount } from '../data/quran';
import { COLOURS } from '../data/tajweed';
import { useTheme } from '../design/theme';
import type { Script } from './glyphs';
export type { Script } from './glyphs';

/** King Fahd Complex page fonts, unmodified: V2 in one ink, and its tajweed edition, whose colours are set to the app's own key. */
type Kind = '2' | '4'; const ROOT = () => `${baseUrl()}mushaf/`;
const state = new Map<string, 'going' | 'ok' | 'bad'>(); const ears = new Set<() => void>(); let beat = 0;
const tell = () => { beat++; ears.forEach((f) => f()); }; const listen = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
const pack = () => (have('glyphs') ? take<{ w: string[]; em2: number[]; em4: number[] }>('glyphs') : null); let asked = false;
const words = () => { if (!asked) { asked = true; fetchPack('glyphs').then(tell, () => { asked = false; }); } return pack(); };
const name = (k: Kind, page: number) => `kf${k}-${page}`;
function load(k: Kind, page: number) {
  const id = name(k, page); if (page < 1 || page > PAGE_COUNT || state.has(id) || typeof FontFace === 'undefined') return; state.set(id, 'going');
  const f = new FontFace(id, `url(${ROOT()}v${k}/p${page}.woff2) format("woff2")`);
  f.load().then(() => { document.fonts.add(f); state.set(id, 'ok'); tell(); }, () => { state.set(id, 'bad'); tell(); setTimeout(() => { if (state.get(id) === 'bad') state.delete(id); }, 20000); });
}
/** Browsers that cannot recolour these fonts keep the older script when tajweed colours are on. */
let paints: boolean | null = null; const canPaint = () => (paints ??= typeof CSS !== 'undefined' && !!CSS.supports?.('font-palette', '--a'));
const made = new Set<string>(); let sheet: HTMLStyleElement | null = null;
/** The places of a palette: 0, 5, 7 and 13 are ink; 10 to 12 the ornament of the ayah number; 1, 2 and 15 silent; 3, 4 and 9 held; 6 nasal; 8 bounces. 14 is a thin ring around a vowel before a pause, a note and not part of the text. */
function palette(family: string, ink: string, dark: boolean, flat: boolean): string {
  const id = `--k${dark ? 'd' : 'l'}${flat ? 'f' : 't'}${ink.replace(/[^a-z0-9]/gi, '')}`; const key = family + id; if (made.has(key)) return id; made.add(key);
  const c = (f: keyof typeof COLOURS) => (flat ? ink : COLOURS[f][dark ? 'dark' : 'light']); const all: string[] = [ink, c('silent'), c('silent'), c('six'), c('stop'), ink, c('nasal'), ink, c('bounce'), c('five')]; const p: Record<number, string> = { ...all, ...(dark ? undefined : { 10: '#0D7A3A', 11: '#B08A3E', 12: '#E6EFE4' } as Record<number, string>), 13: ink, 14: 'rgba(0,0,0,0)', 15: c('silent') };
  if (!sheet) { sheet = document.createElement('style'); document.head.append(sheet); }
  try { sheet.sheet!.insertRule(`@font-palette-values ${id}{font-family:${family};base-palette:${dark ? 1 : 0};override-colors:${Object.entries(p).map(([k, v]) => `${k} ${v}`).join(',')}}`, sheet.sheet!.cssRules.length); } catch { paints = false; }
  return id;
}
/** Two words the mushaf draws as one have an empty place after them. */
function script(ayah: number, k: Kind, text: string[], ink: string, dark: boolean): Script {
  const family = name(k, pageOf(ayah)); const seen = new Map<string, TextStyle>();
  return { scale: k === '4' ? 1.1 : 1.12, t: (w) => text[w] ?? '', end: text[text.length - 1], st: (flat) => { const key = flat ?? ''; let v = seen.get(key); if (!v) { v = (k === '2' ? { fontFamily: family, ...(flat ? { color: flat } : {}) } : { fontFamily: family, color: flat ?? ink, fontPalette: palette(family, flat ?? ink, dark, !!flat) }) as TextStyle; seen.set(key, v); } return v; } };
}
const useBeat = () => useSyncExternalStore(listen, () => beat, () => beat);
const split = (w: string[], a: number) => { const t = w[a].split(' '); return t.length === wordCount(a) + 1 ? t : null; };
export function useScripts(page: number, tajweed: boolean): ((ayah: number) => Script) | null {
  const th = useTheme(); const now = useBeat(); const k: Kind = tajweed ? '4' : '2'; const able = k === '2' || canPaint();
  useEffect(() => { if (able && page > 0) { words(); load(k, page); } }, [k, page, able, now]);
  const ready = able && !!pack() && state.get(name(k, page)) === 'ok';
  return useMemo(() => { if (!ready) return null; const w = pack()!.w; const got = new Map<number, Script>(); return (a: number) => { let s = got.get(a); if (!s) { s = script(a, k, split(w, a)!, th.quran, th.dark); got.set(a, s); } return s; }; }, [ready, k, th.quran, th.dark]);
}
/** The script of one ayah, or null until its page has arrived, when the older font stands in. The page after it is fetched ahead. */
export function useScript(ayah: number, tajweed: boolean): Script | null { const page = pageOf(ayah); const s = useScripts(page, tajweed); useEffect(() => { if (s) load(tajweed ? '4' : '2', page + 1); }, [s, tajweed, page]); return useMemo(() => s?.(ayah) ?? null, [s, ayah]); }
/** How wide each line of the mushaf is, in hundredths of the letter size. */
export const lineEms = (tajweed: boolean): number[] | null => { const p = pack(); return p ? (tajweed ? p.em4 : p.em2) : null; };
