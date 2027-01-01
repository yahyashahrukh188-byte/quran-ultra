import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import { useShown } from '../design/LookContext';
import { contrast, lum, type Bag } from '../design/look';
import { inStudio } from '../design/live';
import type { PieceId } from '../design/parts';
import { ThemeContext, useTheme, type Theme } from '../design/theme';
import { drop, pane } from '../ui/kit';

const n = (v: unknown) => (typeof v === 'number' ? v : undefined); const s = (v: unknown) => (typeof v === 'string' ? v : undefined);
export const rgba = (h: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',')},${Math.round(a * 1000) / 1000})`;
/** The surface a style asks for: fill, edge, shadow and glow. */
export function surface(b: Bag, th: Theme): ViewStyle {
  const o: Record<string, unknown> = {}; const a = (n(b.bgo) ?? 100) / 100; const bg = s(b.bg), bg2 = s(b.bg2); if (bg && bg2) { const g = `linear-gradient(${n(b.ang) ?? 160}deg, ${rgba(bg, a)}, ${rgba(bg2, a)})`; if (Platform.OS === 'web') o.backgroundImage = g; else o.experimental_backgroundImage = g; o.backgroundColor = 'transparent'; } else if (bg) o.backgroundColor = rgba(bg, a); else if (n(b.bgo) !== undefined) o.backgroundColor = rgba(th.raised.slice(0, 7), a * 0.9);
  if (n(b.r) !== undefined && n(b.r)! >= 0) { o.borderRadius = n(b.r); o.borderCurve = 'continuous'; } if (s(b.line) || n(b.lw)) { o.borderWidth = n(b.lw) ?? 1; o.borderColor = s(b.line) ?? th.gold; } const sh: string[] = []; if (n(b.sh)) sh.push(`0px ${Math.round(4 + n(b.sh)! * 0.16)}px ${Math.round(10 + n(b.sh)! * 0.5)}px -6px rgba(0,0,0,${0.25 + n(b.sh)! * 0.006})`); if (n(b.glow)) sh.push(`0px 0px ${Math.round(8 + n(b.glow)! * 0.5)}px ${rgba(s(b.gold) ?? th.gold.slice(0, 7), 0.12 + n(b.glow)! * 0.004)}`); if (sh.length) o.boxShadow = sh.join(', '); else if (bg || n(b.sh) === 0) o.boxShadow = 'none';
  if (n(b.blur) && Platform.OS === 'web') { const q = `blur(${n(b.blur)}px) saturate(1.4)`; o.backdropFilter = q; o.WebkitBackdropFilter = q; } return o as ViewStyle;
}
/** The colours and lettering inside a part. Words are kept readable on a fill they sit on. */
export function lettering(b: Bag, th: Theme): Theme | null {
  const bg = s(b.bg); const ok = (c: string | undefined, min: number) => (c && (!bg || (n(b.bgo) ?? 100) < 50 || contrast(c, bg) >= min) ? c : undefined); let ink = ok(s(b.ink), 3.2); let soft = ok(s(b.soft), 3); let gold = ok(s(b.gold), 2.2); const solid = bg && (n(b.bgo) ?? 100) >= 50; const fill = solid ? (lum(bg) > 0.3 ? '#14110A' : '#FBF7EC') : undefined;
  if (solid) { if (!ink && contrast(th.ink, bg) < 4.5) ink = fill; if (!soft && /^#/.test(th.soft) && contrast(th.soft, bg) < 3.4) soft = fill; if (!gold && contrast(th.gold, bg) < 2.2) gold = fill; }
  const fs = (n(b.fs) ?? 100) / 100; const ff = s(b.ff); if (!ink && !soft && !gold && fs === 1 && (!ff || ff === 'theme')) return null;
  return { ...th, ...(ink ? { ink, soft: soft ?? rgba(ink, 0.78), faint: rgba(ink, 0.62) } : {}), ...(soft ? { soft, faint: soft } : {}), ...(gold ? { gold, goldBright: gold, onGold: contrast('#17130A', gold) > contrast('#FFFDF6', gold) ? '#17130A' : '#FFFDF6', shine: undefined } : {}), ...(ink && solid ? { quran: ink } : {}), fs: fs * (th.fs ?? 1), face: ff === 'display' ? 'Marcellus' : ff === 'ui' ? 'Hanken' : ff === 'read' ? 'Newsreader' : th.face };
}
/** The style of the part being drawn, for the card inside it to take on. */
const Skin = createContext<Bag | null>(null);
export function useSkin(base: ViewStyle): ViewStyle { const b = useContext(Skin); const th = useTheme(); return useMemo(() => (b ? { ...base, ...surface(b, th), ...(n(b.pad) !== undefined ? { padding: n(b.pad), paddingVertical: undefined, paddingHorizontal: undefined } : {}), ...(n(b.h) ? { minHeight: n(b.h) } : {}) } : base), [b, th, base]); }
export const useAlign = () => s(useContext(Skin)?.al);
export const Skinned = ({ bag, children }: { bag: Bag | null; children: ReactNode }) => <Skin.Provider value={bag}>{children}</Skin.Provider>;
/** A card of the page, wearing whatever the studio gave it. */
export function Shell({ children, accent, style }: { children: ReactNode; accent?: boolean; style?: ViewStyle }) { const th = useTheme(); const base = useMemo<ViewStyle>(() => ({ ...(accent ? drop(th, th.r) : pane(th)), padding: 22, ...style }), [th, accent, style]); return <View style={useSkin(base)}>{children}</View>; }
/** One small piece of the app, such as the name or a button, moved and coloured by a design. */
export function El({ id, children, style, glow = true }: { id: PieceId; children: ReactNode; style?: ViewStyle; glow?: boolean }) {
  const b = useShown().pieces?.[id]; const th = useTheme(); const mine = useMemo(() => (b ? lettering(b, th) : null), [b, th]); const tag = inStudio ? { nativeID: `el-${id}` } : {}; if (!b) return inStudio ? <View {...tag} style={style}>{children}</View> : style ? <View style={style}>{children}</View> : <>{children}</>; if (b.hide && !inStudio) return null;
  const edge = surface({ ...b, r: (n(b.r) ?? -1) >= 0 ? b.r : undefined } as Bag, th); const look: ViewStyle = { ...style, ...(b.bg || b.line || (glow && b.glow) ? edge : {}), opacity: b.hide ? 0.25 : (n(b.op) ?? 100) / 100, transform: [{ translateX: n(b.dx) ?? 0 }, { translateY: n(b.dy) ?? 0 }, { scale: (n(b.sc) ?? 100) / 100 }, { rotate: `${n(b.rot) ?? 0}deg` }] };
  return <View {...tag} style={look}>{mine ? <ThemeContext.Provider value={mine}>{children}</ThemeContext.Provider> : children}</View>;
}
