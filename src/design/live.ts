import { ask } from '../data/net';
import { useEffect, useRef, useState } from 'react';
import { AppState, Image, Platform } from 'react-native';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ACCOUNT_KEY, ACCOUNT_URL, accountsOn } from '../account/config';
import { db } from '../account/session';
import { useSettings } from '../state/settings';
import { storage } from '../state/storage';
import { PLAIN, assetsOf, colours, contrast, normalise, type Look } from './look';
import { ENGINE } from './parts';
import { moment, winner } from './when';
import type { Theme } from './theme';

/** Set when the studio is showing this app inside itself. */
export const inStudio = Platform.OS === 'web' && typeof location !== 'undefined' && /[?&]studio=1/.test(location.search) && window.parent !== window;
interface S { look: Look | null; until: string | null; version: number; asked: number; /** The one before, in case the new one cannot be drawn. */ good: { look: Look | null; version: number } | null; /** A version that could not be drawn here. */ bad: number; told: string }
/** A copy for opening at once and for reading without a connection. What counts is always the published version in the database. */
export const useLive = create<S>()(persist(() => ({ look: null, until: null, version: 0, asked: 0, good: null, bad: 0, told: '' }) as S, { name: 'look', version: 1, storage, merge: (old, now) => { const o = { ...now, ...(old as Partial<S>) }; return { ...o, look: o.look ? normalise(o.look) : null }; } }));
interface D { look: Look | null; mode: 'midnight' | 'ivory' | null; urls: Record<string, string>; /** A pretended time, and when it was set. */ sim: { at: number; set: number } | null; /** Lets the calendar decide, as it does for readers. */ auto: boolean; play: { id: string; n: number } | null }
export const useDraft = create<D>()(() => ({ look: null, mode: null, urls: {}, sim: null, auto: false, play: null }));
export const useStudioMode = () => useDraft((s) => s.mode);
/** The time now, or the time the studio is pretending it is. */
export const timeNow = () => { const s = useDraft.getState().sim; return s ? new Date(s.at + Date.now() - s.set) : new Date(); };
export function useTime(every = 30000) { const sim = useDraft((s) => s.sim); const [, beat] = useState(0); useEffect(() => { const id = setInterval(() => beat((n) => n + 1), every); return () => clearInterval(id); }, [every]); void sim; return timeNow(); }
/** Where the reader is. Nothing about the design changes while someone is reciting or being taught. */
export const useWhere = create<{ path: string }>()(() => ({ path: '/' })); const QUIET = /^\/(recite|learn|hifz-session)/;
export const assetUrl = (name: string) => useDraft.getState().urls[name] ?? `${ACCOUNT_URL}/storage/v1/object/public/themes/${name}`;
export const isFilm = (name: string) => /\.(mp4|webm)$/i.test(name);

let busy = false, again = 0, waiting = 0; /** The address the app was opened with. The studio adds `check` when it wants to hear which version is shown. */ const started = Platform.OS === 'web' && typeof location !== 'undefined' ? location.search : '';
const host = () => (Platform.OS === 'web' ? `${location.host}${(process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '')}`.toLowerCase() : Platform.OS);
/** Tells the owner which version this copy of the app is showing. Nothing about the reader is sent. */
async function tell(version: number) { const what = `${version}.${ENGINE}`; const asked = Platform.OS === 'web' && /[?&]check=/.test(started); if (inStudio || (!asked && useLive.getState().told === what)) return; try { const r = await fetch(`${ACCOUNT_URL}/rest/v1/rpc/seen_theme`, { method: 'POST', headers: { apikey: ACCOUNT_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ host: host(), version, engine: ENGINE, build: process.env.EXPO_PUBLIC_BUILD ?? '' }) }); if (r.ok) useLive.setState({ told: what }); } catch { /* it will be told next time */ } }
const ready = (names: string[]) => Promise.race([Promise.all(names.filter((n) => !isFilm(n)).map((n) => Image.prefetch(assetUrl(n)).catch(() => false))), new Promise((r) => setTimeout(r, 7000))]);
/** Fetches the published design. It is checked, its pictures are loaded, and then it takes the place of the old one in one step. */
export async function refreshLook(soon = false) {
  if (!accountsOn || inStudio || busy) return; if (!soon && Date.now() - useLive.getState().asked < 45000) return; busy = true;
  try {
    const head = { apikey: ACCOUNT_KEY }; const v = await ask(`${ACCOUNT_URL}/rest/v1/live?select=version`, { headers: head, cache: 'no-store' }, 1, 15000); if (!v.ok) throw new Error(String(v.status)); const [top] = (await v.json()) as { version: number }[]; const now = useLive.getState(); useLive.setState({ asked: Date.now() }); again = 0;
    if (top && top.version !== now.version && top.version !== now.bad) {
      const r = await ask(`${ACCOUNT_URL}/rest/v1/live?select=doc,until,version`, { headers: head, cache: 'no-store' }, 1, 15000); if (!r.ok) throw new Error(String(r.status)); const [row] = (await r.json()) as { doc: unknown; until: string | null; version: number }[]; const look = row.doc ? normalise(row.doc) : null; if (look) await ready(assetsOf(look));
      const put = () => { if (QUIET.test(useWhere.getState().path)) { clearTimeout(waiting); waiting = setTimeout(put, 4000) as unknown as number; return; } const old = useLive.getState(); const go = () => useLive.setState({ look, until: row.until, version: row.version, good: { look: old.look, version: old.version } }); melt(go); void tell(row.version); }; put();
    } else void tell(now.version);
  } catch { if (again < 6) { again++; setTimeout(() => { busy = false; void refreshLook(true); }, Math.min(60000, 1500 * 2 ** again)); } } finally { busy = false; }
}
const melt = (go: () => void) => { const e = Platform.OS === 'web' ? document.getElementById('stack') : null; if (!e || matchMedia('(prefers-reduced-motion: reduce)').matches) return go(); void e.animate([{ opacity: 1 }, { opacity: 0.15 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished.then((a) => { go(); requestAnimationFrame(() => requestAnimationFrame(() => { a.cancel(); e.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }); })); }); };
/** Called when a design could not be drawn. The last one that worked comes back, and this one is not tried again. */
export function dropLook() { const s = useLive.getState(); useLive.setState({ look: s.good?.look ?? null, bad: s.version, version: s.good?.version ?? 0, until: null, good: null }); }
/** Open apps hear of a new version at once. If that line is down, they look every few minutes and whenever they come back into view. */
let line: { unsubscribe: () => unknown } | null = null;
function hear(on: boolean) { if (on && !line) { try { line = db().channel('live-theme').on('postgres_changes' as never, { event: 'UPDATE', schema: 'public', table: 'live' } as never, () => void refreshLook(true)).subscribe(); } catch { line = null; } } else if (!on && line) { void line.unsubscribe(); line = null; } }
export function startLook() {
  if (inStudio) { window.addEventListener('message', (e) => { if (e.origin !== location.origin || e.source !== window.parent) return; const d = e.data as { kind?: string; look: unknown; light?: boolean; urls?: Record<string, string>; sim?: number | null; auto?: boolean; play?: string }; if (d?.kind === 'play') { useDraft.setState((s) => ({ play: { id: d.play ?? '', n: (s.play?.n ?? 0) + 1 } })); return; } if (d?.kind !== 'look') return; const was = useDraft.getState().sim; useDraft.setState({ look: normalise(d.look), mode: d.light ? 'ivory' : 'midnight', urls: d.urls ?? {}, auto: !!d.auto, sim: d.sim ? (was?.at === d.sim ? was : { at: d.sim, set: Date.now() }) : null }); }); window.parent.postMessage({ kind: 'ready' }, location.origin); return; }
  void refreshLook(true); setTimeout(() => hear(true), 3000); setInterval(() => { if (AppState.currentState !== 'background') void refreshLook(); }, 180000);
  AppState.addEventListener('change', (s) => { if (s === 'active') void refreshLook(); hear(s === 'active'); }); if (Platform.OS === 'web') window.addEventListener('online', () => void refreshLook(true));
}
/** The design to show now: the one being made in the studio, the reader's own choice, the one the calendar calls for, or the usual one. */
export function useLook(on: boolean): Look {
  const live = useLive(); const d = useDraft(); const s = useSettings(); const now = useTime(20000); const held = useRef<Look | null>(null); const path = useWhere((w) => w.path);
  const all = d.look ?? (on && live.look && !(live.until && Date.parse(live.until) < now.getTime()) ? live.look : PLAIN); const season = all.season; let look = all;
  if (season && (!d.look || d.auto)) { const mine = season.choice && !d.look ? s.design : ''; const r = winner(season.rules, moment(now, s, season.shift)); look = (mine && season.themes[mine]) || (r && season.themes[r.theme]) || all; }
  if (!d.look && QUIET.test(path) && held.current) return held.current; held.current = look; return look;
}
const rgba = (h: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`; const unit = (h: string, k = 1) => [1, 3, 5].map((i) => Math.min(1, (parseInt(h.slice(i, i + 2), 16) / 255) * k)) as [number, number, number];
const solid = (c: string) => c.replace(/[\d.]+\)$/, '1)');
/** The theme inside one part that has a colour of its own. Words, icons and the Quran text take whichever shade is clear on it. */
export function paint(t: Theme, tint: string): Theme {
  const dark = contrast('#FFFFFF', tint) >= contrast('#101010', tint); const ink = dark ? '#FFFFFF' : '#101010'; const accent = contrast(t.gold, tint) >= 3.6 ? t.gold : ink; const second = contrast(t.green, tint) >= 3.2 ? t.green : ink;
  return { ...t, dark, surface: tint, raised: tint, sunk: tint, clear: t.clear === 2 ? 1 : t.clear, ink, soft: rgba(ink, 0.84), faint: rgba(ink, 0.74), quran: ink, gold: accent, goldBright: contrast(t.goldBright, tint) >= 4.5 ? t.goldBright : ink, onGold: accent === ink ? tint : t.onGold, green: second, line: rgba(ink, 0.2), glassEdge: rgba(ink, 0.12), wash: rgba(ink, 0.13), greenWash: rgba(ink, 0.13), mark: rgba(ink, 0.26) };
}
/** Lays a look over the main dark and light themes. The colour of the Quran text is worked out here and never taken from the design. */
export function dress(t: Theme, look: Look): Theme {
  const kind = t.id === 'midnight' ? 'dark' : t.id === 'ivory' ? 'light' : null; const glass = ({ solid: 0, calm: 1, clear: 2 } as const)[look.glass]; const clear = look.scene === 'auto' && glass === 2 ? 1 : glass; /* Clouds are bright, so over the live sky glass is frosted and words stay clear. */ const base: Theme = { ...t, head: look.type === 'plain' ? 'HankenSemi' : look.type === 'book' ? 'Newsreader' : undefined, pill: look.pill, shine: look.shine, r: look.round, clear, scene: look.scene, ...(clear === 0 ? { surface: solid(t.surface), glass: solid(t.glass) } : {}) }; const want = kind && look[kind]; if (!kind || !want || !Object.keys(want).length) return base;
  const c = colours(kind, want); const on = contrast(c.accent, '#17130A') > contrast(c.accent, '#FFFDF6') ? '#17130A' : '#FFFDF6'; const quran = contrast(t.quran, c.bg) >= 9 ? t.quran : kind === 'dark' ? '#FFFFFF' : '#000000';
  return { ...base, bg: c.bg, raised: c.card, sunk: c.card, surface: rgba(c.card, clear ? 0.62 : 1), ink: c.text, soft: c.soft, faint: contrast(t.faint, c.bg) >= 4.5 && contrast(t.faint, c.card) >= 4.5 ? t.faint : c.soft, quran, gold: c.accent, goldBright: kind === 'dark' ? c.accent : t.goldBright, onGold: on, line: rgba(c.text, 0.13), green: c.second, greenWash: rgba(c.second, 0.13), greenGlow: unit(c.second, kind === 'dark' ? 0.15 : 1).map((v, i) => (kind === 'dark' ? v : (v + 8 * unit(c.bg)[i]) / 9)) as [number, number, number], wash: rgba(c.accent, 0.11), mark: rgba(c.accent, 0.25), glass: rgba(c.card, clear ? 0.74 : 1), glassEdge: rgba(c.text, 0.1), warm: unit(c.accent, kind === 'dark' ? 0.17 : 1).map((v, i) => (kind === 'dark' ? v : (v + 4 * unit(c.bg)[i]) / 5)) as [number, number, number], cool: unit(c.second, kind === 'dark' ? 0.15 : 1).map((v, i) => (kind === 'dark' ? v : (v + 8 * unit(c.bg)[i]) / 9)) as [number, number, number], dust: unit(c.accent) };
}
