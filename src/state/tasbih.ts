import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './storage';
import { today } from './library';
export const DHIKR = [
  { id: 'subhan', ar: 'سُبْحَانَ اللَّهِ', say: 'Subḥāna-llāh', means: 'Glory be to Allah', goal: 33 }, { id: 'hamd', ar: 'الْحَمْدُ لِلَّهِ', say: 'Al-ḥamdu li-llāh', means: 'Praise be to Allah', goal: 33 }, { id: 'akbar', ar: 'اللَّهُ أَكْبَرُ', say: 'Allāhu akbar', means: 'Allah is the Greatest', goal: 34 },
  { id: 'tahlil', ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ', say: 'Lā ilāha illa-llāh', means: 'There is no god but Allah', goal: 100 }, { id: 'istighfar', ar: 'أَسْتَغْفِرُ اللَّهَ', say: 'Astaghfiru-llāh', means: 'I seek forgiveness from Allah', goal: 100 }, { id: 'salawat', ar: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', say: 'Allāhumma ṣalli ʿalā Muḥammad', means: 'O Allah, send blessings upon Muhammad', goal: 100 },
] as const;
interface State { which: string; counts: Record<string, number>; goals: Record<string, number>; days: Record<string, number>; add: () => void; back: () => void; reset: () => void; choose: (id: string) => void; setGoal: (n: number) => void }
export const useTasbih = create<State>()(persist((set) => ({
  which: 'subhan', counts: {}, goals: {}, days: {},
  add: () => set((s) => { const d = today(); return { counts: { ...s.counts, [s.which]: (s.counts[s.which] ?? 0) + 1 }, days: { ...s.days, [d]: (s.days[d] ?? 0) + 1 } }; }),
  back: () => set((s) => { const n = s.counts[s.which] ?? 0; const d = today(); return n ? { counts: { ...s.counts, [s.which]: n - 1 }, days: { ...s.days, [d]: Math.max(0, (s.days[d] ?? 0) - 1) } } : s; }),
  reset: () => set((s) => ({ counts: { ...s.counts, [s.which]: 0 } })), choose: (which) => set({ which }), setGoal: (n) => set((s) => ({ goals: { ...s.goals, [s.which]: n } })),
}), { name: 'tasbih', version: 1, storage }));
