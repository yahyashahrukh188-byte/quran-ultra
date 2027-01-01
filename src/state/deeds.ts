import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './storage';
import { today } from './library';
/** What someone keeps of his own worship: ticks, counts, aims and thoughts. It stays on this device and is never sent anywhere. */
interface Day { done?: string[]; rakat?: number; dhikr?: number; gave?: number; note?: string }
export interface Aim { id: string; text: string; done: boolean }
interface S { days: Record<string, Day>; aims: Aim[]; change: (f: (d: Day) => Partial<Day>, day?: string) => void; setAims: (a: Aim[]) => void }
export const useDeeds = create<S>()(persist((set) => ({ days: {}, aims: [], change: (f, day = today()) => set((s) => { const d = s.days[day] ?? {}; return { days: { ...s.days, [day]: { ...d, ...f(d) } } }; }), setAims: (aims) => set({ aims: aims.slice(0, 12) }) }), { name: 'deeds', version: 1, storage, partialize: ({ days, aims }) => ({ days, aims }) as S }));
