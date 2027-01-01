import { useSettings, type Settings } from '../state/settings';
/** Room in the Arabic, as shares of its size: between lines, between words, and around each ayah. */
export const AIR: Record<Settings['spacing'], { line: number; word: number; around: number }> = { close: { line: 2.25, word: 0.02, around: 0.2 }, roomy: { line: 2.65, word: 0.17, around: 0.44 }, wide: { line: 3.05, word: 0.32, around: 0.62 } };
export const useAir = () => AIR[useSettings((s) => s.spacing)] ?? AIR.roomy;
