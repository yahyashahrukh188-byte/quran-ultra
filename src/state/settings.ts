import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './storage';
import type { Scene } from '../design/sceneList';

export type ThemeId = 'midnight' | 'obsidian' | 'ivory' | 'classic';
export type Dust = 'off' | 'quiet' | 'full';
export interface Place { lat: number; lng: number; name: string }
export interface Settings {
  theme: ThemeId; /** The picture behind the app. */ scene: Scene; sceneInReader: boolean; /** Quran alone, Quran with translation, or the printed page. */ readerMode: 'flow' | 'study' | 'mushaf'; arabicSize: number; /** Room between the lines and words of the Arabic. */ spacing: 'close' | 'roomy' | 'wide'; translationSize: number;
  translations: string[]; showTranslation: boolean; wordByWord: boolean; tajweed: boolean; /** Remembers what is played, on this device, and suggests more like it. */ learn: boolean;
  dust: Dust; splash: boolean; haptics: boolean; /** Recite: keep the words hidden, wait at a mistake until it is put right, and check how letters are said. */ hideWords: boolean; waitAtSlip: boolean; checkLetters: boolean; /** How a mistake is felt. */ slipFeel: 'strong' | 'gentle' | 'off'; /** A sound at a mistake. Left alone, only where the device cannot vibrate. */ slipSound: boolean | null; /** A lesson stops at a mistake until it is said right. */ lessonWaits: boolean;
  reciter: string; rate: number; highQuality: boolean; continuous: boolean; /** Silence left after each ayah so it can be repeated, as a multiple of its length. 0 is off. */ gap: number; dailyMinutes: number; name: string;
  method: string; methodChosen: boolean; hanafiAsr: boolean; adjust: Record<string, number>; hijriOffset: number; place: Place | null; prayerAlerts: Record<string, boolean>;
  dailyPages: number; reminder: string | null; trackWorship: boolean;
  seasonal: boolean; /** A published design the reader picked. Empty follows the calendar. */ design: string; sound: string; soundLevel: number; tafsir: number; welcomed: boolean; /** May the assistant use the second free service, which can keep questions? */ wideAI: boolean; swiped: boolean;
}
interface Actions { set: (p: Partial<Settings>) => void }
export const defaults: Settings = {
  theme: 'midnight', scene: 'auto', sceneInReader: true, readerMode: 'flow', arabicSize: 34, spacing: 'roomy', translationSize: 16, translations: ['hilali'], showTranslation: true, wordByWord: false, tajweed: true, learn: true,
  dust: 'full', splash: true, haptics: true, hideWords: true, waitAtSlip: false, checkLetters: true, slipFeel: 'strong', slipSound: null, lessonWaits: true, reciter: 'alafasy', rate: 1, highQuality: true, continuous: true, gap: 0, dailyMinutes: 15, name: '',
  method: 'MuslimWorldLeague', methodChosen: false, hanafiAsr: false, adjust: {}, hijriOffset: 0, place: null, prayerAlerts: {}, dailyPages: 4, reminder: null, trackWorship: false,
  seasonal: true, design: '', sound: 'off', soundLevel: 0.35, tafsir: 169, welcomed: false, wideAI: true, swiped: false,
};
export const useSettings = create<Settings & Actions>()(persist((set) => ({ ...defaults, set: (p) => set(p) }), {
  name: 'settings', version: 5, storage,
  // Version 1 opened on the printed page at a smaller size. Everyone moves to the roomier view once, and can change back.
  migrate: (old, v) => { const s = { ...(old as Partial<Settings>) }; if (v < 2) { if (s.readerMode === 'mushaf') s.readerMode = 'flow'; if (s.arabicSize === 28) s.arabicSize = 32; } if (v === 3 && s.theme === 'ivory') s.theme = 'midnight'; /* Tajweed colours became the usual way to read, and the text a little larger. */ if (v < 5) { s.tajweed = true; if (s.arabicSize === 32) s.arabicSize = 34; } return s as Settings & Actions; },
  partialize: ({ set: _s, ...rest }) => rest, // Waiting after each ayah is for one sitting. Left on, it would make every recitation sound broken the next day.
  merge: (saved, now) => ({ ...now, ...(saved as object), gap: 0 }),
}));
