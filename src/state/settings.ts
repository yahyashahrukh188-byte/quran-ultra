import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './storage';

export type ThemeId = 'midnight' | 'obsidian' | 'ivory' | 'classic';
export type Dust = 'off' | 'quiet' | 'full';
export interface Place { lat: number; lng: number; name: string }
export interface Settings {
  theme: ThemeId; readerMode: 'mushaf' | 'study'; arabicSize: number; translationSize: number;
  translations: string[]; showTranslation: boolean; wordByWord: boolean; tajweed: boolean;
  dust: Dust; splash: boolean; haptics: boolean;
  reciter: string; rate: number; highQuality: boolean; continuous: boolean; /** Silence left after each ayah so it can be repeated, as a multiple of its length. 0 is off. */ gap: number; dailyMinutes: number; name: string;
  method: string; methodChosen: boolean; hanafiAsr: boolean; adjust: Record<string, number>; hijriOffset: number; place: Place | null; prayerAlerts: Record<string, boolean>;
  dailyPages: number; reminder: string | null; trackWorship: boolean;
  aiModel: string; tafsir: number;
}
interface Actions { set: (p: Partial<Settings>) => void }
export const defaults: Settings = {
  theme: 'midnight', readerMode: 'mushaf', arabicSize: 28, translationSize: 16, translations: ['hilali'], showTranslation: true, wordByWord: false, tajweed: false,
  dust: 'full', splash: true, haptics: true, reciter: 'alafasy', rate: 1, highQuality: true, continuous: true, gap: 0, dailyMinutes: 15, name: '',
  method: 'MuslimWorldLeague', methodChosen: false, hanafiAsr: false, adjust: {}, hijriOffset: 0, place: null, prayerAlerts: {}, dailyPages: 4, reminder: null, trackWorship: false,
  aiModel: 'claude-sonnet-5-6', tafsir: 169,
};
export const useSettings = create<Settings & Actions>()(persist((set) => ({ ...defaults, set: (p) => set(p) }), {
  name: 'settings', version: 1, storage, partialize: ({ set: _s, ...rest }) => rest, merge: (saved, now) => ({ ...now, ...(saved as object) }),
}));
