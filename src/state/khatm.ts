import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './storage';
import { today, useLibrary } from './library';
/** A plan to read the whole Quran by a date. Progress is the pages read since it began. */
interface S { start: string | null; days: number; begin: (days: number) => void; end: () => void }
export const useKhatm = create<S>()(persist((set) => ({ start: null, days: 30, begin: (days) => set({ start: today(), days }), end: () => set({ start: null }) }), { name: 'khatm', version: 1, storage }));
const day = (s: string) => Date.parse(`${s}T12:00:00`);
export function plan(start: string, days: number, read: Record<string, number[]>, now = today()) {
  const pages = new Set(Object.entries(read).filter(([d]) => d >= start).flatMap(([, p]) => p)); const before = new Set(Object.entries(read).filter(([d]) => d >= start && d < now).flatMap(([, p]) => p)); const passed = Math.max(0, Math.round((day(now) - day(start)) / 86400000)); const left = Math.max(1, days - passed);
  const goal = Math.ceil((604 - before.size) / left); const todayDone = pages.size - before.size; let next = 1; while (next <= 604 && pages.has(next)) next++;
  return { read: pages.size, goal, todayDone, dayNo: Math.min(days, passed + 1), left, next: Math.min(604, next), done: pages.size >= 604, late: passed >= days };
}
export const useKhatmPlan = () => { const k = useKhatm(); const read = useLibrary((s) => s.days); return k.start ? plan(k.start, k.days, read) : null; };
