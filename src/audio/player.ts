import { createAudioPlaylist, setAudioModeAsync, type AudioPlaylist } from 'expo-audio';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from '../state/storage';
import { useSettings } from '../state/settings';
import { SURAHS, refOf, surahOf } from '../data/quran';
import { reciterById } from './reciters';
import { sourcesFor } from './sources';
import { localUri } from './downloads';
import { withRepeats, wordRangeAt, type Track } from './queue';

export interface Playlist { id: string; name: string; items: { reciter: string; surah: number }[] }
export interface QueueItem { reciter: string; surah: number }
interface Now {
  tracks: Track[]; index: number; ayah: number | null; surah: number | null; reciter: string;
  /** Words being recited right now, from published timings. */
  words: [number, number] | null;
  playing: boolean; loading: boolean; time: number; duration: number; error: string | null;
  range: { from: number; to: number; each: number; whole: number } | null; loopSurah: boolean; upNext: QueueItem[]; sleepAt: number | null; sleepAtEnd: boolean;
}
export const usePlayer = create<Now>()(() => ({ tracks: [], index: 0, ayah: null, surah: null, reciter: useSettings.getState().reciter, words: null, playing: false, loading: false, time: 0, duration: 0, error: null, range: null, loopSurah: false, upNext: [], sleepAt: null, sleepAtEnd: false }));

interface Heard { recent: { reciter: string; surah: number; ayah: number; at: number }[]; favourites: string[]; playlists: Playlist[] }
export const useListening = create<Heard & {
  toggleFavourite: (id: string) => void; addPlaylist: (name: string) => string; removePlaylist: (id: string) => void; addTo: (id: string, item: QueueItem) => void; removeFrom: (id: string, n: number) => void;
}>()(persist((set) => ({
  recent: [], favourites: [], playlists: [],
  toggleFavourite: (id) => set((s) => ({ favourites: s.favourites.includes(id) ? s.favourites.filter((x) => x !== id) : [...s.favourites, id] })),
  addPlaylist: (name) => { const id = `${Date.now()}`; set((s) => ({ playlists: [...s.playlists, { id, name: name.trim() || 'Playlist', items: [] }] })); return id; },
  removePlaylist: (id) => set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),
  addTo: (id, item) => set((s) => ({ playlists: s.playlists.map((p) => (p.id === id ? { ...p, items: [...p.items, item] } : p)) })),
  removeFrom: (id, n) => set((s) => ({ playlists: s.playlists.map((p) => (p.id === id ? { ...p, items: p.items.filter((_, i) => i !== n) } : p)) })),
}), { name: 'listening', version: 1, storage }));

let list: AudioPlaylist | null = null;
let ticket = 0; let extending = false;
const get = usePlayer.getState; const put = usePlayer.setState;
const PRE = 0; // basmalah of al-Fatihah

async function tracksFor(reciter: string, surah: number, from: number, to: number): Promise<Track[]> {
  const s = SURAHS[surah - 1]; const files = await sourcesFor(reciter, surah);
  const uri = (n: number) => localUri(reciter, surah, n + 1) ?? files[n].url;
  const out: Track[] = [];
  for (let i = from; i <= to; i++) out.push({ ayah: i, surah, reciter, uri: uri(i - s.first), segments: files[i - s.first].segments });
  if (from === s.first && s.basmalah) {
    try { const b = (await sourcesFor(reciter, 1))[PRE]; out.unshift({ ayah: null, surah, reciter, uri: localUri(reciter, 1, 1) ?? b.url, segments: b.segments }); } catch { /* offline: begin with the first ayah */ }
  }
  return out;
}

function metadata() {
  const { surah, ayah, reciter } = get(); if (!surah) return {};
  return { title: `${SURAHS[surah - 1].name}${ayah === null ? '' : ` ${refOf(ayah).surah}:${refOf(ayah).ayah}`}`, artist: reciterById(reciter).name, albumTitle: 'Quran Ultra' };
}
function follow(index: number) {
  const t = get().tracks[index]; if (!t) return;
  const changedSurah = t.surah !== get().surah;
  put({ index, ayah: t.ayah, surah: t.surah, reciter: t.reciter, words: null, time: 0 });
  list?.updateLockScreenMetadata?.(metadata());
  if (t.ayah !== null) { const { reciter } = get(); const ayah = t.ayah; useListening.setState((s) => ({ recent: [{ reciter, surah: t.surah, ayah, at: Date.now() }, ...s.recent.filter((r) => r.surah !== t.surah)].slice(0, 20) })); }
  if (changedSurah && get().sleepAtEnd) { pause(); put({ sleepAtEnd: false }); }
  if (index >= get().tracks.length - 3) void extend();
}
/** Adds the next surah while the current one is still playing, so listening never has a gap. */
async function extend() {
  const s = get(); if (extending || s.range || s.loopSurah || !s.surah) return;
  const last = s.tracks[s.tracks.length - 1].surah;
  const next: QueueItem | null = s.upNext[0] ?? (useSettings.getState().continuous && last < 114 ? { reciter: s.reciter, surah: last + 1 } : null);
  if (!next) return; extending = true; const mine = ticket;
  try {
    const f = SURAHS[next.surah - 1]; const more = await tracksFor(next.reciter, next.surah, f.first, f.first + f.count - 1);
    if (mine !== ticket) return;
    for (const t of more) list?.add({ uri: t.uri });
    put((p) => ({ tracks: [...p.tracks, ...more], upNext: p.upNext[0] === next ? p.upNext.slice(1) : p.upNext }));
  } catch { /* offline: playback simply ends with this surah */ } finally { extending = false; }
}
function attach(p: AudioPlaylist) {
  p.addListener('trackChanged', ({ currentIndex }) => { if (p === list) follow(currentIndex); });
  p.addListener('playlistStatusUpdate', (st) => {
    if (p !== list) return; const s = get(); const t = s.tracks[st.currentIndex];
    if (st.currentIndex !== s.index) follow(st.currentIndex);
    const w = t ? wordRangeAt(t.segments, st.currentTime * 1000) : null;
    const words = w && s.words && w[0] === s.words[0] && w[1] === s.words[1] ? s.words : w;
    put({ playing: st.playing, loading: !st.isLoaded || (st.isBuffering && !st.playing), time: st.currentTime, duration: st.duration || 0, words });
    if (s.sleepAt && Date.now() >= s.sleepAt) { pause(); put({ sleepAt: null }); }
  });
}
async function start(tracks: Track[], index: number, loop: 'none' | 'all') {
  await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
  list?.destroy(); list = createAudioPlaylist({ sources: tracks.map((t) => ({ uri: t.uri })), loop, updateInterval: 100 });
  put({ tracks }); attach(list); if (index > 0) list.skipTo(index); follow(index);
  list.playbackRate = useSettings.getState().rate; list.play();
  list.setActiveForLockScreen(true, metadata(), { showNextTrack: true, showPreviousTrack: true });
}
export interface PlayOptions { reciter?: string; from?: number; to?: number; each?: number; whole?: number; loop?: boolean; basmalah?: boolean }
/** Plays a surah, starting at an ayah, or a range with repeats. */
export async function play(startAyah: number, o: PlayOptions = {}) {
  const reciter = o.reciter ?? useSettings.getState().reciter; const mine = ++ticket; extending = false;
  const s = surahOf(startAyah); const ranged = o.from !== undefined && o.to !== undefined;
  const from = ranged ? o.from! : s.first; const to = ranged ? o.to! : s.first + s.count - 1;
  put({ loading: true, playing: false, error: null, reciter, surah: s.n, ayah: startAyah, words: null, time: 0, duration: 0, range: ranged ? { from, to, each: o.each ?? 1, whole: o.whole ?? 1 } : null, loopSurah: !!o.loop && !ranged });
  try {
    let base = await tracksFor(reciter, s.n, from, to); if (mine !== ticket) return;
    if (ranged) base = base.filter((t) => t.ayah !== null);
    const tracks = ranged ? withRepeats(base, o.each ?? 1, o.whole === 0 ? 1 : (o.whole ?? 1)) : base;
    let index = tracks.findIndex((t) => t.ayah === startAyah); if (!ranged && startAyah === s.first && tracks[0].ayah === null) index = 0;
    await start(tracks, Math.max(0, index), o.loop || o.whole === 0 ? 'all' : 'none');
  } catch (e) { if (mine === ticket) put({ loading: false, playing: false, error: e instanceof Error ? e.message : 'This recitation could not be played.' }); }
}
export const resume = () => { if (list) list.play(); else { const { ayah } = get(); if (ayah !== null) void play(ayah, { reciter: get().reciter }); } };
export const pause = () => { list?.pause(); };
export const toggle = () => (get().playing ? pause() : resume());
export const next = () => { const s = get(); const n = s.tracks.findIndex((t, i) => i > s.index && t.ayah !== s.ayah); if (n >= 0) list?.skipTo(n); };
export const previous = () => { const s = get(); if (s.time > 3) { void list?.seekTo(0); return; } for (let i = s.index - 1; i >= 0; i--) if (s.tracks[i].ayah !== s.ayah) { list?.skipTo(i); return; } void list?.seekTo(0); };
export const seek = (seconds: number) => { void list?.seekTo(seconds); };
/** Moves to an ayah already in the queue, or starts its surah. */
export const jumpTo = (ayah: number) => { const s = get(); const n = s.tracks.findIndex((t) => t.ayah === ayah); if (list && n >= 0) { list.skipTo(n); list.play(); } else void play(ayah, { reciter: s.reciter }); };
export const setRate = (rate: number) => { useSettings.getState().set({ rate }); if (list) list.playbackRate = rate; };
export const changeReciter = (id: string) => { useSettings.getState().set({ reciter: id }); const { ayah, surah, range } = get(); const at = ayah ?? (surah ? SURAHS[surah - 1].first : null); if (at !== null && list) void play(at, range ? { reciter: id, ...range } : { reciter: id }); else put({ reciter: id }); };
export const setLoopSurah = (on: boolean) => {
  put({ loopSurah: on }); if (!list) return; list.loop = on ? 'all' : 'none';
  if (!on) return; const s = get(); // a surah queued behind this one would otherwise join the loop
  for (let i = s.tracks.length - 1; i > s.index; i--) { if (s.tracks[i].surah === s.surah) break; list.remove(i); s.tracks.pop(); }
  put({ tracks: [...s.tracks] });
};
export const sleepIn = (minutes: number | null | 'surah') => put({ sleepAt: typeof minutes === 'number' ? Date.now() + minutes * 60000 : null, sleepAtEnd: minutes === 'surah' });
export const enqueue = (item: QueueItem) => put((s) => ({ upNext: [...s.upNext, item] }));
export const unqueue = (n: number) => put((s) => ({ upNext: s.upNext.filter((_, i) => i !== n) }));
export const playList = (items: QueueItem[]) => { if (!items.length) return; const f = SURAHS[items[0].surah - 1].first; void play(f, { reciter: items[0].reciter }).then(() => put({ upNext: items.slice(1) })); };
export const stop = () => { ticket++; list?.clearLockScreenControls?.(); list?.destroy(); list = null; put({ tracks: [], index: 0, playing: false, loading: false, ayah: null, surah: null, words: null, range: null, upNext: [], error: null, sleepAt: null, sleepAtEnd: false }); };
