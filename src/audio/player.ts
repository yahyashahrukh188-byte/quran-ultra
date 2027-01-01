import { LIKE, like, type Liked } from './liking';
import { hear, type Heard as Sitting } from './foryou';
import { makeEngine, type Engine } from './engine';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from '../state/storage';
import { useSettings } from '../state/settings';
import type { Reciter } from './reciters';
import { SURAHS, refOf, surahOf } from '../data/quran';
import { findReciter, surahFile } from './catalogue';
import { sourcesFor } from './sources';
import { localSurah, localUri, openKept } from './downloads';
import { clipAt, flows, gapFor, layFiles, unbroken, withRepeats, wordRangeAt, type Clip } from './queue';
import { useLibrary } from '../state/library';
import { wholeSurah } from '../data/quranCom';

export interface Playlist { id: string; name: string; items: { reciter: string; surah: number }[] }
export interface QueueItem { reciter: string; surah: number }
interface Now {
  clips: Clip[]; index: number; ayah: number | null; surah: number | null; reciter: string;
  /** Words being recited right now, from published timings. */
  words: [number, number] | null;
  playing: boolean; loading: boolean; time: number; duration: number; error: string | null;
  /** Set while the player waits for the listener to repeat the ayah. */
  turn: { until: number; ms: number } | null;
  range: { from: number; to: number; each: number; whole: number } | null; loopSurah: boolean; upNext: QueueItem[]; sleepAt: number | null; sleepAtEnd: boolean;
}
const idle = { clips: [], index: 0, ayah: null, surah: null, words: null, playing: false, loading: false, time: 0, duration: 0, error: null, turn: null, range: null, loopSurah: false, upNext: [], sleepAt: null, sleepAtEnd: false };
export const usePlayer = create<Now>()(() => ({ ...idle, reciter: useSettings.getState().reciter }));

interface Heard { /** What was listened to and when, to learn from. */ log: Sitting[]; /** How much each reciter is listened to and looked for. */ liked: Liked; recent: { reciter: string; surah: number; ayah: number; at: number }[]; favourites: string[]; playlists: Playlist[] }
export const useListening = create<Heard & {
  toggleFavourite: (id: string) => void; addPlaylist: (name: string) => string; removePlaylist: (id: string) => void; addTo: (id: string, item: QueueItem) => void; removeFrom: (id: string, n: number) => void;
}>()(persist((set) => ({
  recent: [], favourites: [], playlists: [], liked: {}, log: [],
  toggleFavourite: (id) => set((s) => ({ favourites: s.favourites.includes(id) ? s.favourites.filter((x) => x !== id) : [...s.favourites, id] })),
  addPlaylist: (name) => { const id = `${Date.now()}`; set((s) => ({ playlists: [...s.playlists, { id, name: name.trim() || 'Playlist', items: [] }] })); return id; },
  removePlaylist: (id) => set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),
  addTo: (id, item) => set((s) => ({ playlists: s.playlists.map((p) => (p.id === id ? { ...p, items: [...p.items, item] } : p)) })),
  removeFrom: (id, n) => set((s) => ({ playlists: s.playlists.map((p) => (p.id === id ? { ...p, items: p.items.filter((_, i) => i !== n) } : p)) })),
}), { name: 'listening', version: 1, storage }));

export const forgetTaste = () => useListening.setState({ liked: {}, log: [], recent: [] });
export const likeReciter = (id: string, n: number) => useSettings.getState().learn && useListening.setState((s) => ({ liked: like(s.liked, id, n) }));

let list: Engine | null = null; let at: number[] = []; let files = 0;
let ticket = 0; let extending = false; let turnTimer: ReturnType<typeof setTimeout> | null = null; let unsaved = 0; let lastTick = 0; let quiet = 0;
/** A place inside a recording we asked for. A player that is still loading can ignore the request, so it is asked again until it lands. */
let aim: { ms: number; asked: number; until: number } | null = null;
/** Gives up on a recording whose server never answers, so the listener is told instead of left on "Loading". */
let patience: ReturnType<typeof setTimeout> | null = null;
function expectSound() {
  if (patience) clearTimeout(patience); const mine = ticket;
  patience = setTimeout(() => { patience = null; const s = get(); if (mine !== ticket || !list || list.isLoaded || s.turn || !s.loading || s.time > 0) return; noSound(); }, 25000);
}
const sourceKey = (r: Reciter) => (r.whole && !broken.has(r.id) ? r.id : `mq:${r.id}`);
/** Whether the same voice can be had from somewhere else. */
const hasSpare = (r: Reciter) => { const key = sourceKey(r); return !broken.has(key) && !!(key === r.id ? r.mq || r.dirs || r.timed : r.dirs || r.timed); };
/** The recording will not load. Uses the reciter's separate ayahs when there are any, and otherwise says so plainly. */
function noSound() {
  const s = get(); const r = findReciter(s.reciter); aim = null; const one = s.clips[s.index]?.from !== undefined; const key = sourceKey(r); if (one && s.surah && hasSpare(r)) { broken.add(key); void play(s.ayah ?? SURAHS[s.surah - 1].first, { reciter: r.id, loop: s.loopSurah, steady, ...(s.range ?? {}) }); return; }
  list?.pause(); put({ loading: false, playing: false, error: 'This stopped loading. Tap play to carry on.' });
}
const get = usePlayer.getState; const put = usePlayer.setState; /** Set when something else decides what follows each ayah, such as a lesson. */ let steady = false; const gap = () => (steady ? 0 : useSettings.getState().gap);

/** Reciters whose unbroken recordings did not load this time. Their separate ayahs are used instead. */
const broken = new Set<string>();
const online = () => (globalThis.navigator as { onLine?: boolean } | undefined)?.onLine !== false;
async function clipsFor(reciter: string, surah: number, from: number, to: number): Promise<Clip[]> {
  const s = SURAHS[surah - 1]; const r = findReciter(reciter); await openKept(reciter, surah);
  const mine = r.whole ? localSurah(reciter, surah) : null; if (r.whole && (mine || !broken.has(reciter))) try {
    const f = await wholeSurah(r.whole, surah); const out: Clip[] = f.ayahs.filter((a) => (a.ayah === null ? from === s.first : a.ayah >= from && a.ayah <= to)).map((a) => ({ ayah: a.ayah, surah, reciter, uri: mine ?? f.url, segments: a.segments, from: a.from, to: a.to }));
    if (from === s.first && s.basmalah && out[0].ayah !== null) { await openKept(reciter, 1); const lead = localSurah(reciter, 1); if (!mine || lead || online()) try { const b = await wholeSurah(r.whole, 1); const a = b.ayahs.find((x) => x.ayah === 0)!; out.unshift({ ayah: null, surah, reciter, uri: lead ?? b.url, segments: [], from: a.from, to: a.to }); } catch { /* begin with the first ayah */ } }
    return out;
  } catch { /* try the next recording of the same voice */ }
  if (r.mq && (!broken.has(`mq:${r.id}`) || !(r.dirs || r.timed))) try {
    const f = await surahFile(r.mq, surah, useSettings.getState().highQuality); const uri = (r.whole ? null : localSurah(reciter, surah)) ?? f.url;
    return unbroken(f.ayahs).filter((a) => (a.ayah === null ? from === s.first : a.ayah >= from && a.ayah <= to)).map((a) => ({ ayah: a.ayah, surah, reciter, uri, segments: a.segments, from: a.from, to: a.to }));
  } catch (e) { if (!r.dirs && !r.timed) throw e; /* fall back to a file for each ayah */ }
  const src = await sourcesFor(reciter, surah); const uri = (n: number) => localUri(reciter, surah, n + 1) ?? src[n].url; const out: Clip[] = [];
  for (let i = from; i <= to; i++) out.push({ ayah: i, surah, reciter, uri: uri(i - s.first), segments: src[i - s.first].segments });
  if (from === s.first && s.basmalah) { try { const b = (await sourcesFor(reciter, 1))[0]; out.unshift({ ayah: null, surah, reciter, uri: localUri(reciter, 1, 1) ?? b.url, segments: [] }); } catch { /* offline: begin with the first ayah */ } }
  return out;
}
function metadata() { const { surah, ayah, reciter } = get(); if (!surah) return {}; return { title: `${SURAHS[surah - 1].name}${ayah === null ? '' : ` ${refOf(ayah).surah}:${refOf(ayah).ayah}`}`, artist: findReciter(reciter).name, albumTitle: 'Suhuf' }; }
const saveHeard = () => { if (unsaved >= 1) { useLibrary.getState().heard(unsaved); const id = get().reciter; if (id) likeReciter(id, (LIKE.minute * unsaved) / 60); const n = get().surah, sec = unsaved; if (id && n && useSettings.getState().learn) useListening.setState((s) => ({ log: hear(s.log ?? [], id, n, sec) })); unsaved = 0; } };
const lengthOf = (c: Clip, fallback: number) => (c.from !== undefined ? c.to! - c.from : fallback * 1000);

function follow(index: number) {
  const c = get().clips[index]; if (!c) return; const before = get(); if (c.surah !== before.surah || c.reciter !== before.reciter) saveHeard(); const newSurah = c.surah !== before.surah;
  put({ index, ayah: c.ayah, surah: c.surah, reciter: c.reciter, words: null, time: 0, duration: c.from !== undefined ? (c.to! - c.from) / 1000 : before.duration });
  list?.describe(metadata()); saveHeard();
  if (c.ayah !== null) { const ayah = c.ayah; useListening.setState((s) => ({ recent: [{ reciter: c.reciter, surah: c.surah, ayah, at: Date.now() }, ...s.recent.filter((r) => r.surah !== c.surah)].slice(0, 20) })); }
  if (newSurah && before.sleepAtEnd) { pause(); put({ sleepAtEnd: false }); }
  if (index >= get().clips.length - 3) void extend();
}
/** Moves the system player to a clip. `quiet` hides the moments in between, when it still reports the old place. */
function goTo(index: number, start: boolean) {
  const c = get().clips[index]; if (!list || !c) return; endTurn(); quiet = Date.now() + 350;
  const from = (c.from ?? 0) / 1000; const moved = list.currentIndex !== at[index]; if (moved) list.skipTo(at[index]); if (!moved || from > 0) void list.seekTo(from); aim = from > 0 ? { ms: from * 1000, asked: Date.now(), until: Date.now() + 15000 } : null;
  follow(index); if (start) { list.play(); if (moved) expectSound(); }
}
function endTurn() { if (turnTimer) clearTimeout(turnTimer); turnTimer = null; if (get().turn) put({ turn: null }); }
/** The reciter has finished an ayah: hold still long enough for it to be repeated, then carry on from `next`. */
function giveTurn(done: Clip, seconds: number, next: number) {
  if (get().turn) return; const ms = gapFor(lengthOf(done, seconds) / (useSettings.getState().rate || 1), gap()); list?.pause(); put({ turn: { until: Date.now() + ms, ms }, words: null });
  turnTimer = setTimeout(() => { turnTimer = null; const last = next >= get().clips.length; put({ turn: null }); if (!last) goTo(next, true); else if (get().loopSurah || get().range?.whole === 0) goTo(0, true); else put({ playing: false }); }, ms);
}
/** Goes straight on without waiting out the silence. */
export const skipTurn = () => { const s = get(); if (s.turn) goTo(Math.min(s.index + 1, s.clips.length - 1), true); };

/** Adds the next surah while the current one is still playing, so listening never has a gap. */
async function extend() {
  const s = get(); if (extending || s.range || s.loopSurah || !s.surah) return; const last = s.clips[s.clips.length - 1]; const have = findReciter(last.reciter).surahs;
  let after = last.surah + 1; while (after <= 114 && have && !have.includes(after)) after++;
  const next: QueueItem | null = s.upNext[0] ?? (useSettings.getState().continuous && after <= 114 ? { reciter: last.reciter, surah: after } : null); if (!next) return; extending = true; const mine = ticket;
  try {
    const f = SURAHS[next.surah - 1]; const more = await clipsFor(next.reciter, next.surah, f.first, f.first + f.count - 1); if (mine !== ticket) return;
    const laid = layFiles(more); laid.files.forEach((uri) => list?.add({ uri })); at = [...at, ...laid.at.map((x) => x + files)]; files += laid.files.length;
    put((p) => ({ clips: [...p.clips, ...more], upNext: p.upNext[0] === next ? p.upNext.slice(1) : p.upNext }));
  } catch { /* offline: playback simply ends with this surah */ } finally { extending = false; }
}
function attach(p: Engine) {
  p.onStatus((st) => {
    if (p !== list) return; const s = get(); if (st.failed) { noSound(); return; } if (s.turn) return; const now = Date.now();
    if (st.playing) { if (lastTick && now - lastTick < 1500) unsaved += (now - lastTick) / 1000; lastTick = now; if (unsaved > 20) saveHeard(); } else lastTick = 0;
    if (now < quiet && st.currentIndex !== at[s.index]) return;
    if (aim) {
      if (Math.abs(st.currentTime * 1000 - aim.ms) < 1200 || now > aim.until) aim = null;
      else { if (st.isLoaded && now - aim.asked > 300) { aim.asked = now; void list?.seekTo(aim.ms / 1000); } put({ playing: st.playing, loading: true }); return; }
    }
    const ms = st.currentTime * 1000; const here = s.clips[s.index]; if (!here) return;
    const place = now < quiet ? s.index : clipAt(s.clips, at, st.currentIndex, ms, s.index);
    // Someone is repeating after the reciter: stop as this ayah ends, before the next begins.
    if (gap() > 0 && here.ayah !== null && now >= quiet) {
      if (here.from !== undefined ? ms >= here.to! - 30 || place > s.index : place !== s.index) { giveTurn(here, s.duration, s.index + 1); return; }
      if (st.didJustFinish) { giveTurn(here, s.duration, s.index + 1); return; }
    }
    // One recording holds the whole surah: jump when a repeat, or the end of a passage, means it should not run on.
    if (here.from !== undefined && now >= quiet && ms >= here.to! - 20) {
      const next = s.clips[s.index + 1]; if (next && !flows(here, next)) { goTo(s.index + 1, true); return; }
      if (!next && (s.range || s.loopSurah)) { if (s.loopSurah || s.range?.whole === 0) goTo(0, true); else { list?.pause(); put({ playing: false }); } return; }
    }
    if (st.didJustFinish && here.from !== undefined && s.clips[s.index + 1] && at[s.index + 1] === at[s.index] && !flows(here, s.clips[s.index + 1])) { goTo(s.index + 1, true); return; }
    if (st.didJustFinish && here.from !== undefined && !s.clips[s.index + 1] && (s.loopSurah || s.range?.whole === 0)) { goTo(0, true); return; }
    if (here.from === undefined && gap() === 0) p.hurry?.(st.duration - st.currentTime);
    if (place !== s.index) follow(place);
    const c = get().clips[place]; const w = wordRangeAt(c.segments, ms); const cur = get().words; const base = c.from ?? 0;
    put({ ...(st.playing && s.error ? { error: null } : {}), playing: st.playing, loading: st.playing && (!st.isLoaded || st.isBuffering), time: Math.max(0, (ms - base) / 1000), duration: c.from !== undefined ? (c.to! - c.from) / 1000 : st.duration || 0, words: w && cur && w[0] === cur[0] && w[1] === cur[1] ? cur : w });
    if (s.sleepAt && now >= s.sleepAt) { pause(); put({ sleepAt: null }); }
  });
}
async function start(clips: Clip[], index: number, loop: boolean) {
  const mine = ticket;
  const laid = layFiles(clips); at = laid.at; files = laid.files.length; list?.destroy();
  const made = await makeEngine(laid.files, loop && clips[0].from === undefined && gap() === 0 ? 'all' : 'none', { next: () => next(), previous: () => previous(), play: () => resume(), pause: () => pause() }); if (mine !== ticket) { made.destroy(); return; } list = made;
  put({ clips }); list.spare = clips[0].from !== undefined && hasSpare(findReciter(clips[0].reciter)); attach(list); goTo(index, false); list.describe(metadata()); list.playbackRate = useSettings.getState().rate; list.play(); expectSound();
}
export interface PlayOptions { reciter?: string; from?: number; to?: number; each?: number; whole?: number; loop?: boolean; /** Plays straight through, whatever pause the reader likes between ayahs. */ steady?: boolean }
/** Streams a surah, starting at an ayah, or a passage with repeats. */
export async function play(startAyah: number, o: PlayOptions = {}) {
  const reciter = o.reciter ?? useSettings.getState().reciter; const mine = ++ticket; steady = !!o.steady; extending = false; aim = null; endTurn(); saveHeard();
  const s = surahOf(startAyah); const ranged = o.from !== undefined && o.to !== undefined; const from = ranged ? o.from! : s.first; const to = ranged ? o.to! : s.first + s.count - 1;
  list?.pause(); put({ loading: true, playing: false, error: null, reciter, surah: s.n, ayah: startAyah, words: null, time: 0, duration: 0, range: ranged ? { from, to, each: o.each ?? 1, whole: o.whole ?? 1 } : null, loopSurah: !!o.loop && !ranged });
  try {
    let base = await clipsFor(reciter, s.n, from, to); if (mine !== ticket) return; if (ranged) base = base.filter((t) => t.ayah !== null);
    const clips = ranged ? withRepeats(base, o.each ?? 1, o.whole === 0 ? 1 : (o.whole ?? 1)) : base;
    let index = clips.findIndex((t) => t.ayah === startAyah); if (!ranged && startAyah === s.first && clips[0].ayah === null) index = 0;
    await start(clips, Math.max(0, index), !!o.loop || o.whole === 0);
  } catch (e) { if (mine === ticket) put({ loading: false, playing: false, error: e instanceof Error ? e.message : 'This recitation could not be played.' }); }
}
export const resume = () => { const s = get(); if (s.turn) { skipTurn(); return; } if (list && !s.error) list.play(); else if (s.surah) void play(s.ayah ?? SURAHS[s.surah - 1].first, { reciter: s.reciter, loop: s.loopSurah, steady, ...(s.range ?? {}) }); };
export const pause = () => { const t = get().turn; if (t) { endTurn(); quiet = 0; const i = get().index + 1; if (i < get().clips.length) goTo(i, false); } list?.pause(); put({ playing: false }); saveHeard(); };
export const toggle = () => (get().playing && !get().turn ? pause() : get().turn ? pause() : resume());
export const next = () => { const s = get(); const n = s.clips.findIndex((t, i) => i > s.index && t.ayah !== s.ayah); if (n >= 0) goTo(n, true); };
export const previous = () => { const s = get(); if (s.time > 3 || s.turn) { goTo(s.index, true); return; } for (let i = s.index - 1; i >= 0; i--) if (s.clips[i].ayah !== s.ayah) { goTo(i, true); return; } goTo(s.index, true); };
export const seek = (seconds: number) => { const c = get().clips[get().index]; endTurn(); aim = null; void list?.seekTo((c?.from ?? 0) / 1000 + seconds); };
/** Moves to an ayah already in the queue, or starts its surah. */
export const jumpTo = (ayah: number) => { const s = get(); const n = s.clips.findIndex((t) => t.ayah === ayah); if (list && n >= 0) goTo(n, true); else void play(ayah, { reciter: s.reciter }); };
export const setRate = (rate: number) => { useSettings.getState().set({ rate }); if (list) list.playbackRate = rate; };
export const setGap = (n: number) => { useSettings.getState().set({ gap: n }); if (n > 0 && list) list.loop = 'none'; if (n === 0 && get().turn) skipTurn(); };
/** Plays someone the listener picked, and remembers him as their reciter from now on. */
export function playFrom(reciter: string, ayah: number) { if (useSettings.getState().reciter !== reciter) useSettings.getState().set({ reciter }); likeReciter(reciter, LIKE.played); return play(ayah, { reciter }); }
/** Makes this the voice used everywhere. Nothing starts playing that was not already. */
export const pickVoice = (id: string) => { likeReciter(id, LIKE.chosen); if (get().playing) changeReciter(id); else useSettings.getState().set({ reciter: id }); };
export const changeReciter = (id: string) => { useSettings.getState().set({ reciter: id }); const { ayah, surah, range } = get(); const a = ayah ?? (surah ? SURAHS[surah - 1].first : null); if (a !== null && list) void play(a, range ? { reciter: id, ...range } : { reciter: id }); else put({ reciter: id }); };
export const setLoopSurah = (on: boolean) => {
  put({ loopSurah: on }); if (!list) return; const s = get(); list.loop = on && gap() === 0 && s.clips[0]?.from === undefined ? 'all' : 'none'; if (!on) return;
  // A surah queued behind this one would otherwise join the loop.
  let keep = s.clips.length; while (keep > s.index + 1 && s.clips[keep - 1].surah !== s.surah) keep--; const n = at[keep - 1] + 1; for (let i = files - 1; i >= n; i--) list.remove(i); files = n; at = at.slice(0, keep); put({ clips: s.clips.slice(0, keep) });
};
export const sleepIn = (minutes: number | null | 'surah') => put({ sleepAt: typeof minutes === 'number' ? Date.now() + minutes * 60000 : null, sleepAtEnd: minutes === 'surah' });
export const enqueue = (item: QueueItem) => put((s) => ({ upNext: [...s.upNext, item] }));
export const unqueue = (n: number) => put((s) => ({ upNext: s.upNext.filter((_, i) => i !== n) }));
export const playList = (items: QueueItem[]) => { if (!items.length) return; const f = SURAHS[items[0].surah - 1].first; void play(f, { reciter: items[0].reciter }).then(() => put({ upNext: items.slice(1) })); };
export const stop = () => { ticket++; endTurn(); saveHeard(); list?.quiet(); list?.destroy(); list = null; put({ ...idle }); };
