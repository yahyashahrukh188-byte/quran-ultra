import { useRoute } from 'expo-router';
import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { useSettings } from '../state/settings';
import { dress, inStudio, useStudioMode } from './live';
import { PLAIN, type Look } from './look';
import { PAGES, type PageId } from './parts';
import { THEMES, ThemeContext, useTheme } from './theme';

/** The design being shown, for the parts of the app that draw it. */
export const LookContext = createContext<Look>(PLAIN); export const useShown = () => useContext(LookContext);
const PageContext = createContext<PageId | null>(null); export const usePageId = () => useContext(PageContext);
const idOf = (route: string): PageId | null => (route === 'index' ? 'home' : Object.hasOwn(PAGES, route) ? (route as PageId) : null);
/** Wraps one page, and gives it its own colours when a design has some for it. */
export function Dressed({ children }: { children: ReactNode }) {
  const id = idOf(useRoute().name); const look = useShown(); const th = useTheme(); const mode = useStudioMode(); const own = id ? look.pages?.[id] : undefined; void mode;
  const mine = useMemo(() => (own && (own.dark || own.light) && (th.id === 'midnight' || th.id === 'ivory') ? dress(THEMES[th.id], { ...look, dark: own.dark ?? look.dark, light: own.light ?? look.light }) : null), [own, look, th.id]);
  return <PageContext.Provider value={id}>{mine ? <ThemeContext.Provider value={mine}>{children}</ThemeContext.Provider> : children}</PageContext.Provider>;
}
/** The background a design made for this page. Someone who chose his own background keeps it. */
export function useSheets() { const look = useShown(); const id = usePageId(); const mine = useSettings((s) => s.scene); const list = (id && look.pages?.[id]?.layers) || look.layers; return list?.length && (mine === 'auto' || inStudio) ? list : null; }
