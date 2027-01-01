import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './storage';
import { today } from './library';
import { divide, newPortion, review, type Grade, type Portion } from '../hifz/schedule';
import { wordCount } from '../data/quran';
import type { Track } from '../recite/track';

export interface Plan { id: string; name: string; from: number; to: number; pace: number; queue: [number, number][]; started: string }
export interface Take { id: string; at: number; from: number; to: number; slips: { ayah: number; word: number; kind: string; words?: number; /** Said right on going back. */ fixed?: boolean }[]; words: number; /** How long it took, in ms. */ ms?: number }
interface State { portions: Portion[]; plans: Plan[]; takes: Take[]; perDay: Record<string, number> }
interface Actions {
  addPlan: (name: string, from: number, to: number, pace: number) => void; removePlan: (id: string) => void;
  /** Moves the next portion of a plan into today's learning. */
  startNext: (id: string) => Portion | null; addPortion: (from: number, to: number) => void; removePortion: (id: string) => void;
  grade: (id: string, g: Grade, weak?: number[]) => void; addTake: (t: Take) => void; removeTake: (id: string) => void;
}
export const useHifz = create<State & Actions>()(persist((set, get) => ({
  portions: [], plans: [], takes: [], perDay: {},
  addPlan: (name, from, to, pace) => set((s) => ({ plans: [...s.plans, { id: `${Date.now()}`, name, from, to, pace, queue: divide(from, to, wordCount, pace), started: today() }] })),
  removePlan: (id) => set((s) => ({ plans: s.plans.filter((p) => p.id !== id) })),
  startNext: (id) => {
    const plan = get().plans.find((p) => p.id === id); const next = plan?.queue[0]; if (!plan || !next) return null;
    const portion = newPortion(next[0], next[1], today());
    set((s) => ({ plans: s.plans.map((p) => (p.id === id ? { ...p, queue: p.queue.slice(1) } : p)), portions: s.portions.some((x) => x.id === portion.id) ? s.portions : [...s.portions, portion] }));
    return portion;
  },
  addPortion: (from, to) => set((s) => (s.portions.some((p) => p.id === `${from}-${to}`) ? s : { portions: [...s.portions, newPortion(from, to, today())] })),
  removePortion: (id) => set((s) => ({ portions: s.portions.filter((p) => p.id !== id) })),
  grade: (id, g, weak = []) => set((s) => { const d = today(); return { portions: s.portions.map((p) => (p.id === id ? review(p, g, d, weak) : p)), perDay: { ...s.perDay, [d]: (s.perDay[d] ?? 0) + 1 } }; }),
  addTake: (t) => set((s) => ({ takes: [t, ...s.takes].slice(0, 400) })), removeTake: (id) => set((s) => ({ takes: s.takes.filter((t) => t.id !== id) })),
}), { name: 'hifz', version: 1, storage }));
/** What is kept of a recitation: where it slipped, never the sound of it. */
export const takeOf = (t: Track, ms?: number, to = t.to): Take => ({ id: `${Date.now()}-${t.from}`, at: Date.now(), ...(ms ? { ms: Math.round(ms) } : {}), from: t.from, to, words: t.far + 1, slips: t.slips.map((x) => ({ ayah: x.ayah, word: x.word, kind: x.error, ...(x.words > 1 ? { words: x.words } : {}), ...(x.fixed ? { fixed: true } : {}) })) });
/** Whether it is known well enough to be asked for from memory, or should be taught again. */
export const isKnown = (p: Portion) => p.reviews.length > 0 && p.reviews[p.reviews.length - 1].grade !== 'forgot';
