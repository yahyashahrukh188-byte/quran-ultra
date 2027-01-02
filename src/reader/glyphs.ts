import type { TextStyle } from 'react-native';
/** The King Fahd Complex draws every word of the mushaf as one picture, with a font for each of the 604 pages. This says which picture a word is, and how to show it. */
export interface Script {
  /** A share of the usual size, so both scripts look equally large. */
  scale: number;
  /** What to write for a word. Empty where two words are drawn together: the one before holds both. */
  t: (word: number) => string;
  /** How to write it: in the ink and tajweed colours, or wholly in one colour. */
  st: (flat?: string) => TextStyle;
  end: string;
}
/** Phones keep the single Uthmanic Hafs font for now, which needs no download. */
export const useScript = (_ayah: number, _tajweed: boolean): Script | null => null;
export const useScripts = (_page: number, _tajweed: boolean): ((ayah: number) => Script) | null => null;
export const lineEms = (_tajweed: boolean): number[] | null => null;
