import { createContext, useContext } from 'react';
import { Platform } from 'react-native';
import type { ThemeId } from '../state/settings';

export interface Theme {
  id: ThemeId; dark: boolean; /** Corner roundness. */ r: number;
  bg: string; raised: string; sunk: string; line: string;
  ink: string; soft: string; faint: string; quran: string;
  /** The leading colour. (The name is from the first design.) */ gold: string; goldBright: string; /** The second colour: progress, things that are on, and what is being recited. */ green: string; greenWash: string; greenGlow: [number, number, number]; onGold: string; /** A touch of gold, kept for the ornaments around the Quran text. */ brass: string; wash: string; mark: string; glass: string; glassEdge: string; error: string;
  /** Shader colours, 0 to 1. */
  warm: [number, number, number]; cool: [number, number, number]; dust: [number, number, number];
}
export const THEMES: Record<ThemeId, Theme> = {
  midnight: { id: 'midnight', dark: true, r: 26, bg: '#0B100F', raised: '#161D1B', sunk: '#101615', line: 'rgba(235,245,241,0.10)', ink: '#F3F6F5', soft: '#AEB8B4', faint: '#87918D', quran: '#F4F6F4', gold: '#4CC79C', goldBright: '#7FE0BD', onGold: '#04140E', brass: '#CDB67E', wash: 'rgba(76,199,156,0.12)', mark: 'rgba(76,199,156,0.26)', glass: 'rgba(28,36,34,0.95)', glassEdge: 'rgba(255,255,255,0.16)', error: '#F0A08C', green: '#4CC79C', greenWash: 'rgba(76,199,156,0.15)', greenGlow: [0.030, 0.140, 0.108], warm: [0.095, 0.110, 0.098], cool: [0.050, 0.075, 0.100], dust: [0.55, 0.85, 0.74] },
  obsidian: { id: 'obsidian', dark: true, r: 26, bg: '#1B1F1E', raised: '#262B2A', sunk: '#171A19', line: 'rgba(235,245,241,0.11)', ink: '#EFF2F1', soft: '#B9C1BE', faint: '#959E9A', quran: '#F4F6F4', gold: '#62CBA5', goldBright: '#8FE3C5', onGold: '#06170F', brass: '#CFBA86', wash: 'rgba(98,203,165,0.12)', mark: 'rgba(98,203,165,0.25)', glass: 'rgba(42,48,46,0.95)', glassEdge: 'rgba(255,255,255,0.15)', error: '#F0AA98', green: '#62CBA5', greenWash: 'rgba(98,203,165,0.15)', greenGlow: [0.090, 0.190, 0.158], warm: [0.150, 0.165, 0.152], cool: [0.110, 0.135, 0.158], dust: [0.60, 0.85, 0.76] },
  ivory: { id: 'ivory', dark: false, r: 26, bg: '#F4F7F6', raised: '#FFFFFF', sunk: '#E9EEEC', line: 'rgba(16,32,27,0.10)', ink: '#0F1513', soft: '#515C58', faint: '#66716D', quran: '#0E1412', gold: '#0B7557', goldBright: '#0E8F6B', onGold: '#FFFFFF', brass: '#8A6D2C', wash: 'rgba(11,117,87,0.08)', mark: 'rgba(11,140,104,0.20)', glass: 'rgba(255,255,255,0.95)', glassEdge: 'rgba(255,255,255,0.85)', error: '#B23A22', green: '#0B7557', greenWash: 'rgba(11,140,104,0.11)', greenGlow: [0.800, 0.930, 0.888], warm: [0.965, 0.945, 0.900], cool: [0.880, 0.930, 0.965], dust: [0.10, 0.52, 0.40] },
  classic: { id: 'classic', dark: false, r: 26, bg: '#F3EBDA', raised: '#FBF6EA', sunk: '#E8DFCB', line: 'rgba(56,44,20,0.14)', ink: '#241D10', soft: '#594E39', faint: '#6A5E46', quran: '#1F180C', gold: '#2A6248', goldBright: '#33775A', onGold: '#FFFDF6', brass: '#7A5B1E', wash: 'rgba(42,98,72,0.10)', mark: 'rgba(42,120,88,0.22)', glass: 'rgba(250,245,232,0.96)', glassEdge: 'rgba(255,255,255,0.6)', error: '#93331C', green: '#2A6248', greenWash: 'rgba(42,98,72,0.12)', greenGlow: [0.850, 0.890, 0.790], warm: [0.935, 0.880, 0.760], cool: [0.905, 0.905, 0.850], dust: [0.20, 0.45, 0.33] },
};
export const ThemeContext = createContext<Theme>(THEMES.midnight);
export const useTheme = () => useContext(ThemeContext);

/** Apple devices and browsers use their own system letters, so nothing is downloaded and text looks at home. Android carries Hanken. */
export const SYSTEM = Platform.OS === 'ios' || Platform.OS === 'web'; const own = Platform.OS === 'web' ? '-apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, sans-serif' : 'System';
export const F = SYSTEM ? { display: own, ui: own, uiMedium: own, uiBold: own, read: own, readItalic: own, quran: 'UthmanicHafs' } : { display: 'HankenSemi', ui: 'Hanken', uiMedium: 'HankenMedium', uiBold: 'HankenSemi', read: 'Hanken', readItalic: 'Hanken', quran: 'UthmanicHafs' };
/** System letters take their weight from here; Hanken has a file for each. */
export const W = (SYSTEM ? { bold: '700', semi: '600', medium: '500' } : {}) as { bold?: '700'; semi?: '600'; medium?: '500' };
/** Spacing steps on a 4-point grid. */
export const sp = (n: number) => n * 4;
export const spring = { sheet: { damping: 32, stiffness: 320, mass: 0.9 }, soft: { damping: 26, stiffness: 210, mass: 1 }, tap: { damping: 22, stiffness: 420, mass: 0.6 } } as const;
export const GUTTER = 22;
export const MEASURE = 680;
/** Wide enough for a tablet's layout. */
export const WIDE = 760;
/** Space at the sides. A phone keeps its margin; a tablet uses its whole width, up to `most`. */
export const edge = (width: number, most = 1280) => (width >= WIDE ? Math.max(34, (width - most) / 2) : GUTTER);
export const columns = (width: number) => (width >= 1120 ? 3 : width >= WIDE ? 2 : 1);
