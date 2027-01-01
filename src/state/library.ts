import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { sat, type Sat } from '../home/upnext';
import { useSettings } from './settings';
import { storage } from './storage';
import { pageOf } from '../data/quran';

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export interface Bookmark { ayah: number; at: number; collection: string }
export interface Note { text: string; at: number }
export interface Library {
  bookmarks: Bookmark[]; collections: string[]; notes: Record<number, Note>;
  /** Sittings with a surah, to learn what is read and when. */ reads: Sat[]; lastRead: { ayah: number; at: number } | null; recent: { ayah: number; at: number }[];
  /** Pages read, by day. The gilded edge is drawn from this. */
  days: Record<string, number[]>; readPages: Record<number, string>;
  listened: Record<string, number>; searches: string[]; worship: Record<string, string[]>;
}
interface Actions {
  toggleBookmark: (ayah: number, collection?: string) => boolean; moveBookmark: (ayah: number, collection: string) => void;
  addCollection: (name: string) => void; removeCollection: (name: string) => void; setNote: (ayah: number, text: string) => void;
  visit: (ayah: number) => void; pageRead: (page: number) => void; addSearch: (q: string) => void; heard: (seconds: number) => void; clearSearches: () => void; clearHistory: () => void; toggleWorship: (day: string, prayer: string) => void;
}
export const SAVED = 'Saved';
export const useLibrary = create<Library & Actions>()(persist((set, get) => ({
  bookmarks: [], collections: [SAVED], notes: {}, reads: [], lastRead: null, recent: [], days: {}, readPages: {}, listened: {}, searches: [], worship: {},
  toggleBookmark: (ayah, collection = SAVED) => {
    const has = get().bookmarks.some((b) => b.ayah === ayah);
    set((s) => ({ bookmarks: has ? s.bookmarks.filter((b) => b.ayah !== ayah) : [{ ayah, at: Date.now(), collection }, ...s.bookmarks] }));
    return !has;
  },
  moveBookmark: (ayah, collection) => set((s) => ({ bookmarks: s.bookmarks.map((b) => (b.ayah === ayah ? { ...b, collection } : b)) })),
  addCollection: (name) => { const n = name.trim(); if (n) set((s) => (s.collections.includes(n) ? s : { collections: [...s.collections, n] })); },
  removeCollection: (name) => { if (name !== SAVED) set((s) => ({ collections: s.collections.filter((c) => c !== name), bookmarks: s.bookmarks.map((b) => (b.collection === name ? { ...b, collection: SAVED } : b)) })); },
  setNote: (ayah, text) => set((s) => { const notes = { ...s.notes }; if (text.trim()) notes[ayah] = { text: text.trim(), at: Date.now() }; else delete notes[ayah]; return { notes }; }),
  visit: (ayah) => set((s) => {
    if (s.lastRead?.ayah === ayah) return s;
    const at = Date.now(); const surahPage = pageOf(ayah);
    return { ...(useSettings.getState().learn ? { reads: sat(s.reads ?? [], ayah, at) } : {}), lastRead: { ayah, at }, recent: [{ ayah, at }, ...s.recent.filter((r) => Math.abs(pageOf(r.ayah) - surahPage) > 3)].slice(0, 30) };
  }),
  pageRead: (page) => set((s) => {
    const d = today(); const list = s.days[d] ?? []; if (list.includes(page)) return s;
    return { days: { ...s.days, [d]: [...list, page] }, readPages: { ...s.readPages, [page]: d } };
  }),
  heard: (seconds) => set((s) => { const d = today(); return { listened: { ...s.listened, [d]: Math.round((s.listened[d] ?? 0) + seconds) } }; }),
  addSearch: (q) => { const t = q.trim(); if (t.length > 1) set((s) => ({ searches: [t, ...s.searches.filter((x) => x !== t)].slice(0, 12) })); },
  clearSearches: () => set({ searches: [] }),
  clearHistory: () => set({ reads: [], recent: [], days: {}, readPages: {}, listened: {}, lastRead: null }),
  toggleWorship: (day, prayer) => set((s) => { const l = s.worship[day] ?? []; return { worship: { ...s.worship, [day]: l.includes(prayer) ? l.filter((p) => p !== prayer) : [...l, prayer] } }; }),
}), { name: 'library', version: 1, storage }));
