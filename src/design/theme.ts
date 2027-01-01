import { createContext, useContext } from 'react';
import type { Scene } from './sceneList';
import type { ThemeId } from '../state/settings';

export interface Theme {
  id: ThemeId; dark: boolean; /** Corner roundness. */ r: number;
  bg: string; raised: string; sunk: string; line: string;
  ink: string; soft: string; faint: string; quran: string;
  gold: string; goldBright: string; /** The second colour: progress, things that are on, and what is being recited. */ green: string; greenWash: string; greenGlow: [number, number, number]; onGold: string; wash: string; mark: string; glass: string; glassEdge: string; /** What cards are made of. */ surface: string; /** How glassy everything is: 0 solid, 1 calm, 2 clear. */ clear: 0 | 1 | 2; /** The background a design chose, for people who have not chosen their own. */ scene: Scene; error: string;
  /** Lettering of headings, round buttons, and a second colour blended into buttons, when a design asks for them. */ head?: string; pill?: boolean; shine?: string; /** Word size and lettering inside one part. */ fs?: number; face?: string;
  /** Shader colours, 0 to 1. */
  warm: [number, number, number]; cool: [number, number, number]; dust: [number, number, number];
}
export const THEMES: Record<ThemeId, Theme> = {
  midnight: { id: 'midnight', dark: true, r: 18, bg: '#050506', raised: '#101113', sunk: '#0A0A0C', line: 'rgba(236,229,212,0.11)', ink: '#F0EADC', soft: '#B3ADA0', faint: '#8A857A', quran: '#EFE8D9', gold: '#C8AA70', goldBright: '#E8D6AC', onGold: '#17130A', wash: 'rgba(200,170,112,0.10)', mark: 'rgba(200,170,112,0.24)', glass: 'rgba(22,25,25,0.94)', glassEdge: 'rgba(244,240,226,0.17)', surface: 'rgba(20,24,23,0.62)', clear: 2, scene: 'mix', error: '#E09A86', green: '#4FB58C', greenWash: 'rgba(63,176,132,0.13)', greenGlow: [0.018, 0.118, 0.085], warm: [0.150, 0.118, 0.066], cool: [0.060, 0.062, 0.072], dust: [0.90, 0.76, 0.50] },
  obsidian: { id: 'obsidian', dark: true, r: 18, bg: '#1A1B1D', raised: '#242528', sunk: '#151617', line: 'rgba(236,229,212,0.12)', ink: '#ECE8DE', soft: '#B9B5AB', faint: '#96928A', quran: '#F2EEE4', gold: '#CDB27C', goldBright: '#E8D6AC', onGold: '#1A1509', wash: 'rgba(205,178,124,0.10)', mark: 'rgba(205,178,124,0.23)', glass: 'rgba(38,39,42,0.95)', glassEdge: 'rgba(240,228,200,0.13)', surface: 'rgba(38,39,42,0.92)', clear: 2, scene: 'mix', error: '#E3A391', green: '#62BC97', greenWash: 'rgba(80,186,144,0.13)', greenGlow: [0.065, 0.165, 0.130], warm: [0.205, 0.175, 0.125], cool: [0.145, 0.150, 0.165], dust: [0.90, 0.78, 0.54] },
  ivory: { id: 'ivory', dark: false, r: 18, bg: '#F8F7F3', raised: '#FFFFFF', sunk: '#EFEDE6', line: 'rgba(32,30,24,0.12)', ink: '#1D1C1A', soft: '#57544C', faint: '#716D63', quran: '#141311', gold: '#7F6226', goldBright: '#A68442', onGold: '#FFFDF6', wash: 'rgba(166,132,66,0.10)', mark: 'rgba(190,150,70,0.24)', glass: 'rgba(253,252,248,0.95)', glassEdge: 'rgba(60,50,30,0.12)', surface: 'rgba(255,255,255,0.62)', clear: 2, scene: 'mix', error: '#9C3A22', green: '#1D6B4F', greenWash: 'rgba(29,107,79,0.09)', greenGlow: [0.872, 0.930, 0.896], warm: [0.945, 0.905, 0.820], cool: [0.930, 0.932, 0.930], dust: [0.66, 0.50, 0.22] },
  classic: { id: 'classic', dark: false, r: 18, bg: '#EFE5CD', raised: '#F7EFDC', sunk: '#E6DABD', line: 'rgba(64,46,16,0.17)', ink: '#2A2114', soft: '#5B4D35', faint: '#6E5F43', quran: '#211808', gold: '#735214', goldBright: '#94702A', onGold: '#FCF5E3', wash: 'rgba(148,112,42,0.11)', mark: 'rgba(170,125,45,0.26)', glass: 'rgba(246,238,219,0.96)', glassEdge: 'rgba(80,58,20,0.16)', surface: 'rgba(250,244,229,0.92)', clear: 2, scene: 'mix', error: '#93331C', green: '#2A6248', greenWash: 'rgba(42,98,72,0.11)', greenGlow: [0.820, 0.860, 0.740], warm: [0.905, 0.835, 0.680], cool: [0.915, 0.880, 0.800], dust: [0.58, 0.42, 0.15] },
};
export const ThemeContext = createContext<Theme>(THEMES.midnight);
export const useTheme = () => useContext(ThemeContext);

export const F = { display: 'Marcellus', ui: 'Hanken', uiMedium: 'HankenMedium', uiBold: 'HankenSemi', read: 'Newsreader', readItalic: 'NewsreaderItalic', quran: 'UthmanicHafs' } as const;
/** Spacing steps on a 4-point grid. */
export const sp = (n: number) => n * 4;
export const spring = { sheet: { damping: 32, stiffness: 320, mass: 0.9 }, soft: { damping: 26, stiffness: 210, mass: 1 }, tap: { damping: 22, stiffness: 420, mass: 0.6 } } as const;
export const GUTTER = 24;
export const MEASURE = 680;
/** Wide enough for a tablet's layout. */
export const WIDE = 760;
/** Space at the sides. A phone keeps its margin; a tablet uses its whole width, up to `most`. */
export const edge = (width: number, most = 1280) => (width >= WIDE ? Math.max(34, (width - most) / 2) : GUTTER);
export const columns = (width: number) => (width >= 1120 ? 3 : width >= WIDE ? 2 : 1);
