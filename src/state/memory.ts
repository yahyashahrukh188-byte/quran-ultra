import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './storage';
/** Things the reader has told the assistant that are worth keeping. They stay on this device, and can be removed one by one. */
interface S { facts: string[]; keep: (f: string) => void; drop: (f: string) => void; clear: () => void }
const same = (a: string, b: string) => a.toLowerCase().replace(/\W+/g, ' ').trim() === b.toLowerCase().replace(/\W+/g, ' ').trim();
export const useMemory = create<S>()(persist((set) => ({ facts: [], keep: (f) => set((s) => { const t = f.trim().slice(0, 200); return !t || s.facts.some((x) => same(x, t)) ? s : { facts: [...s.facts, t].slice(-30) }; }), drop: (f) => set((s) => ({ facts: s.facts.filter((x) => x !== f) })), clear: () => set({ facts: [] }) }), { name: 'memory', version: 1, storage }));
