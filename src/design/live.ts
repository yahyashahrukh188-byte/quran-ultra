import { AppState, Platform } from 'react-native';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ACCOUNT_KEY, ACCOUNT_URL, accountsOn } from '../account/config';
import { storage } from '../state/storage';
import { PLAIN, colours, contrast, normalise, type Look } from './look';
import type { Theme } from './theme';

/** Set when the studio is showing this app inside itself. */
export const inStudio = Platform.OS === 'web' && typeof location !== 'undefined' && /[?&]studio=1/.test(location.search) && window.parent !== window;
interface S { look: Look | null; until: string | null; version: number; asked: number }
export const useLive = create<S>()(persist(() => ({ look: null, until: null, version: 0, asked: 0 }) as S, { name: 'look', version: 1, storage }));
export const useDraft = create<{ look: Look | null; mode: 'midnight' | 'ivory' | null }>()(() => ({ look: null, mode: null }));
export const useStudioMode = () => useDraft((s) => s.mode);
let at = 0;
/** Fetches the look that is live. A published design reaches everyone the next time their app opens or returns to view. */
export async function refreshLook() {
  if (!accountsOn || inStudio || Date.now() - at < 60000) return; at = Date.now();
  try { const r = await fetch(`${ACCOUNT_URL}/rest/v1/live?select=doc,until,version`, { headers: { apikey: ACCOUNT_KEY } }); if (!r.ok) return; const [row] = (await r.json()) as { doc: unknown; until: string | null; version: number }[]; if (row && row.version !== useLive.getState().version) useLive.setState({ look: row.doc ? normalise(row.doc) : null, until: row.until, version: row.version }); } catch { /* offline: keep the last one */ }
}
export function startLook() {
  if (inStudio) { window.addEventListener('message', (e) => { if (e.origin !== location.origin || e.source !== window.parent || (e.data as { kind?: string })?.kind !== 'look') return; const d = e.data as { look: unknown; light?: boolean }; useDraft.setState({ look: normalise(d.look), mode: d.light ? 'ivory' : 'midnight' }); }); window.parent.postMessage({ kind: 'ready' }, location.origin); return; }
  void refreshLook(); AppState.addEventListener('change', (s) => { if (s === 'active') void refreshLook(); });
}
export function useLook(on: boolean): Look { const live = useLive(); const draft = useDraft((s) => s.look); if (draft) return draft; return on && live.look && !(live.until && Date.parse(live.until) < Date.now()) ? live.look : PLAIN; }
const rgba = (h: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`; const unit = (h: string, k = 1) => [1, 3, 5].map((i) => Math.min(1, (parseInt(h.slice(i, i + 2), 16) / 255) * k)) as [number, number, number];
const solid = (c: string) => c.replace(/[\d.]+\)$/, '1)');
/** The theme inside one part that has a colour of its own. Words, icons and the Quran text take whichever shade is clear on it. */
export function paint(t: Theme, tint: string): Theme {
  const dark = contrast('#FFFFFF', tint) >= contrast('#101010', tint); const ink = dark ? '#FFFFFF' : '#101010'; const accent = contrast(t.gold, tint) >= 3.6 ? t.gold : ink; const second = contrast(t.green, tint) >= 3.2 ? t.green : ink;
  return { ...t, dark, surface: tint, raised: tint, sunk: tint, clear: t.clear === 2 ? 1 : t.clear, ink, soft: rgba(ink, 0.84), faint: rgba(ink, 0.74), quran: ink, gold: accent, goldBright: contrast(t.goldBright, tint) >= 4.5 ? t.goldBright : ink, onGold: accent === ink ? tint : t.onGold, green: second, line: rgba(ink, 0.2), glassEdge: rgba(ink, 0.12), wash: rgba(ink, 0.13), greenWash: rgba(ink, 0.13), mark: rgba(ink, 0.26) };
}
/** Lays a look over the main dark and light themes. The colour of the Quran text is worked out here and never taken from the design. */
export function dress(t: Theme, look: Look): Theme {
  const kind = t.id === 'midnight' ? 'dark' : t.id === 'ivory' ? 'light' : null; const glass = ({ solid: 0, calm: 1, clear: 2 } as const)[look.glass]; const clear = look.scene === 'auto' && glass === 2 ? 1 : glass; /* Clouds are bright, so over the live sky glass is frosted and words stay clear. */ const base: Theme = { ...t, r: look.round, clear, scene: look.scene, ...(clear === 0 ? { surface: solid(t.surface), glass: solid(t.glass) } : {}) }; const want = kind && look[kind]; if (!kind || !want || !Object.keys(want).length) return base;
  const c = colours(kind, want); const on = contrast(c.accent, '#17130A') > contrast(c.accent, '#FFFDF6') ? '#17130A' : '#FFFDF6'; const quran = contrast(t.quran, c.bg) >= 9 ? t.quran : kind === 'dark' ? '#FFFFFF' : '#000000';
  return { ...base, bg: c.bg, raised: c.card, sunk: c.card, surface: rgba(c.card, clear ? 0.62 : 1), ink: c.text, soft: c.soft, faint: contrast(t.faint, c.bg) >= 4.5 && contrast(t.faint, c.card) >= 4.5 ? t.faint : c.soft, quran, gold: c.accent, goldBright: kind === 'dark' ? c.accent : t.goldBright, onGold: on, line: rgba(c.text, 0.13), green: c.second, greenWash: rgba(c.second, 0.13), greenGlow: unit(c.second, kind === 'dark' ? 0.15 : 1).map((v, i) => (kind === 'dark' ? v : (v + 8 * unit(c.bg)[i]) / 9)) as [number, number, number], wash: rgba(c.accent, 0.11), mark: rgba(c.accent, 0.25), glass: rgba(c.card, clear ? 0.74 : 1), glassEdge: rgba(c.text, 0.1), warm: unit(c.accent, kind === 'dark' ? 0.17 : 1).map((v, i) => (kind === 'dark' ? v : (v + 4 * unit(c.bg)[i]) / 5)) as [number, number, number], cool: unit(c.second, kind === 'dark' ? 0.15 : 1).map((v, i) => (kind === 'dark' ? v : (v + 8 * unit(c.bg)[i]) / 9)) as [number, number, number], dust: unit(c.accent) };
}
