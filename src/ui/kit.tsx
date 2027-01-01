import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import { Children, type ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle, useWindowDimensions } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TURNS, soften, useRouter } from './go';
import { useSettings } from '../state/settings';
import { F, sp, spring, useTheme, type Theme, edge, WIDE } from '../design/theme';
import { Icon, type IconName } from './Icon';
import { Atmosphere } from '../design/Atmosphere';
import { bends } from '../design/bend';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'strong' | 'label' | 'meta' | 'read' | 'arabic' | 'figure';
const V: Record<Variant, TextStyle> = {
  display: { fontFamily: F.display, fontSize: 36, lineHeight: 43, letterSpacing: 0.1 },
  title: { fontFamily: F.display, fontSize: 25, lineHeight: 32 },
  heading: { fontFamily: F.display, fontSize: 19, lineHeight: 26, letterSpacing: 0.1 },
  body: { fontFamily: F.ui, fontSize: 16, lineHeight: 25 },
  strong: { fontFamily: F.uiMedium, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: F.uiMedium, fontSize: 14, lineHeight: 19 },
  meta: { fontFamily: F.ui, fontSize: 13.5, lineHeight: 19 },
  read: { fontFamily: F.read, fontSize: 17, lineHeight: 26 },
  arabic: { fontFamily: F.quran, fontSize: 26, lineHeight: 48, writingDirection: 'rtl', textAlign: 'right' },
  figure: { fontFamily: F.display, fontSize: 30, lineHeight: 36, fontVariant: ['lining-nums'] },
};
type Tone = 'ink' | 'soft' | 'faint' | 'gold' | 'error' | 'quran';
const sized = (st: StyleProp<TextStyle>, k: number, face?: string): TextStyle => { const q = (StyleSheet.flatten(st) ?? {}) as TextStyle; return { ...q, ...(k !== 1 ? { fontSize: (q.fontSize ?? 16) * k, lineHeight: q.lineHeight ? q.lineHeight * k : undefined } : {}), ...(face && q.fontFamily !== F.quran ? { fontFamily: face } : {}) }; };
export function T({ v = 'body', tone = 'ink', style, center, ...p }: TextProps & { v?: Variant; tone?: Tone; center?: boolean }) {
  const th = useTheme();
  return <Text maxFontSizeMultiplier={v === 'display' || v === 'arabic' ? 1.3 : 1.7} {...p} style={((st: StyleProp<TextStyle>) => (th.fs && th.fs !== 1) || th.face ? sized(st, th.fs ?? 1, th.face) : st)([V[v], th.head && (v === 'display' || v === 'title' || v === 'heading' || v === 'figure') && { fontFamily: th.head }, { color: th[tone] }, center && { textAlign: 'center' }, style])} />;
}

export const tick = () => { if (useSettings.getState().haptics && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };
export const thud = () => { if (useSettings.getState().haptics && Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {}); };

/** In the browser these move by style alone, off the main thread. */
export const GLIDE = (Platform.OS === 'web' ? { transitionProperty: 'transform, background-color, border-color', transitionDuration: '380ms', transitionTimingFunction: 'cubic-bezier(.3,1.25,.45,1)' } : null) as ViewStyle | null;
/** Any tappable thing. Gives slightly under the finger and settles with a spring. */
const AP = Animated.createAnimatedComponent(Pressable);
export function Tap({ style, scale = 0.97, onPressIn, onPressOut, ...p }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scale?: number }) {
  const k = useSharedValue(0);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: 1 - k.value * (1 - scale) }], opacity: 1 - 0.12 * k.value }));
  // In the browser this is done for everything at once, in go.web.ts.
  if (Platform.OS === 'web') return <Pressable accessibilityRole="button" {...p} onPressIn={onPressIn} onPressOut={onPressOut} style={style} />;
  return <AP accessibilityRole="button" {...p} onPressIn={(e) => { k.value = withSpring(1, spring.tap); onPressIn?.(e); }} onPressOut={(e) => { k.value = withSpring(0, spring.tap); onPressOut?.(e); }} style={[style, a]} />;
}

export function Button({ title, onPress, kind = 'primary', icon, busy, disabled, style }: { title: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'plain' | 'danger'; icon?: IconName; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const th = useTheme(); const c = kind === 'primary' ? th.onGold : kind === 'danger' ? th.error : kind === 'plain' ? th.gold : th.ink;
  return (
    <Tap disabled={disabled || busy} onPress={onPress} accessibilityLabel={title} accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={[{ minHeight: 50, paddingHorizontal: kind === 'plain' ? 0 : 20, borderRadius: Math.min(25, th.r * 0.8), flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1 },
        kind === 'primary' && drop(th, Math.min(25, th.r * 0.95)), (kind === 'quiet' || kind === 'danger') && pane(th, Math.min(25, th.r * 0.95)), style]}>
      {busy ? <ActivityIndicator size="small" color={c} /> : icon ? <Icon name={icon} size={18} color={c} /> : null}
      <Text style={{ fontFamily: F.uiBold, fontSize: 15, color: c }}>{title}</Text>
    </Tap>
  );
}
const POP = { animationName: { from: { opacity: 0.2, transform: [{ scale: 0.55 }] }, '60%': { opacity: 1, transform: [{ scale: 1.14 }] }, to: { opacity: 1, transform: [{ scale: 1 }] } }, animationDuration: '340ms', animationTimingFunction: 'ease-out' } as object;
/** A drawing that gives a small jump when it turns into another, or fills in. */
export function LiveIcon({ name, filled, ...p }: { name: IconName; size?: number; color: string; filled?: boolean }) {
  const what = `${name}${filled ? 1 : 0}`; const [first] = useState(what); const moved = useRef(false); if (what !== first) moved.current = true;
  return <Animated.View key={what} style={moved.current ? POP : undefined}><Icon name={name} filled={filled} {...p} /></Animated.View>;
}
export function IconButton({ name, label, onPress, size = 22, color, filled, style, disabled }: { name: IconName; label: string; onPress: () => void; size?: number; color?: string; filled?: boolean; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  const th = useTheme();
  return <Tap onPress={onPress} disabled={disabled} accessibilityLabel={label} hitSlop={6} scale={0.9} style={[{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1 }, style]}><LiveIcon name={name} size={size} color={color ?? th.ink} filled={filled} /></Tap>;
}

const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable();
/** Liquid Glass where the system has it, blur on earlier iOS, and a deep translucent surface with a lit edge on Android. */
/** The edge of a surface. Calm by default: a soft shadow under things that float. A design can ask for clear glass, with light caught on its rim. */
export const rim = (th: Theme, float?: boolean) => {
  const under = float ? [th.dark ? '0px 10px 30px -12px rgba(0,0,0,0.7)' : '0px 10px 28px -14px rgba(50,60,40,0.26)'] : th.dark ? [] : ['0px 4px 14px -10px rgba(50,60,40,0.20)'];
  const lit = !th.clear ? [] : th.clear === 1 ? (th.dark ? ['inset 0px 1px 0px rgba(255,255,255,0.30)', 'inset 0px 22px 34px -26px rgba(255,255,255,0.42)', 'inset 0px -1px 0px rgba(255,255,255,0.07)'] : ['inset 0px 1px 0px rgba(255,255,255,1)', 'inset 0px 20px 30px -22px rgba(255,255,255,0.95)']) : th.dark ? ['inset 0px 1px 0.5px rgba(255,255,255,0.30)', 'inset 1px 0px 0.5px rgba(255,255,255,0.09)', 'inset -1px -1px 0.5px rgba(255,255,255,0.07)', 'inset 0px 14px 22px -14px rgba(255,255,255,0.13)', 'inset 0px -16px 24px -18px rgba(90,220,165,0.13)'] : ['inset 0px 1px 0.5px rgba(255,255,255,1)', 'inset 0px -1px 0.5px rgba(40,60,48,0.12)', 'inset 0px 16px 22px -12px rgba(255,255,255,0.9)', 'inset 0px -18px 24px -18px rgba(29,107,79,0.13)'];
  return [...lit, ...under].join(', ') || undefined;
};
const BEND = Platform.OS === 'web' && bends();
/** Glass that floats over what is behind it: it blurs, bends and brightens it. Real Liquid Glass where the phone has it. */
export function Glass({ children, style, radius = 22, tint }: { children: ReactNode; style?: StyleProp<ViewStyle>; radius?: number; tint?: string }) {
  const th = useTheme(); const shape: ViewStyle = { borderRadius: radius, borderCurve: 'continuous', overflow: 'hidden' };
  if (liquid && th.clear === 2) return <GlassView glassEffectStyle="regular" isInteractive tintColor={tint} colorScheme={th.dark ? 'dark' : 'light'} style={[shape, style]}>{children}</GlassView>;
  const edge: ViewStyle = { boxShadow: rim(th, true), borderWidth: StyleSheet.hairlineWidth, borderColor: th.glassEdge };
  if (th.clear && Platform.OS === 'ios') return <View style={[shape, edge, style]}><BlurView intensity={th.clear === 2 ? 48 : 70} tint={th.dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'} style={StyleSheet.absoluteFill} />{children}</View>;
  if (th.clear && Platform.OS === 'web') { const full = th.clear === 2; const f = full ? `${BEND ? 'url(#bend) ' : ''}blur(${BEND ? 7 : 16}px) saturate(1.7) brightness(${th.dark ? 1.12 : 1.03})` : 'blur(24px) saturate(1.6)'; return <View style={[shape, edge, { backgroundColor: tint ?? (full ? (th.dark ? 'rgba(14,20,19,0.74)' : 'rgba(255,255,255,0.58)') : th.glass), backdropFilter: f, WebkitBackdropFilter: f } as ViewStyle, style]}>{children}</View>; }
  return <View style={[shape, edge, { backgroundColor: th.glass }, style]}>{children}</View>;
}
/** A card on the page: frosted glass that takes its colour from the sky behind it. */
/** Native phones cannot blur behind an ordinary card, so there it is a little deeper instead. */
const body = (th: Theme) => (Platform.OS === 'web' || th.clear !== 1 ? th.surface : th.surface.replace(/[\d.]+\)$/, '0.68)'));
export const pane = (th: Theme, r = th.r): ViewStyle => ({ borderRadius: r, borderCurve: 'continuous', backgroundColor: th.clear === 2 ? (th.dark ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.62)') : body(th), borderWidth: StyleSheet.hairlineWidth, borderColor: th.glassEdge, boxShadow: rim(th), ...(th.clear === 1 && Platform.OS === 'web' ? (FROST as object) : {}) });
const FROST = { backdropFilter: 'blur(22px) saturate(1.55)', WebkitBackdropFilter: 'blur(22px) saturate(1.55)' };
/** The main button on a screen: one flat colour, with only a hint of light along the top. */
export const drop = (th: Theme, r: number): ViewStyle => ({ borderRadius: th.pill && r > 15 ? 40 : r, borderCurve: 'continuous', backgroundColor: th.gold, ...(th.shine ? { experimental_backgroundImage: `linear-gradient(180deg, ${th.shine}, ${th.gold})`, backgroundImage: `linear-gradient(180deg, ${th.shine}, ${th.gold})` } : {}), boxShadow: th.clear === 2 ? `inset 0px 1px 0.5px rgba(255,255,255,0.7), inset 0px 12px 16px -10px rgba(255,255,255,0.45), inset 0px -12px 18px -10px rgba(60,36,0,0.35), 0px 8px 22px -10px rgba(0,0,0,0.4)` : `inset 0px 1px 0px rgba(255,255,255,${th.dark ? 0.75 : 0.3}), inset 0px 14px 18px -12px rgba(255,255,255,${th.dark ? 0.6 : 0.25}), 0px 10px 26px -14px rgba(0,0,0,0.55)` });

export function Rule({ style }: { style?: StyleProp<ViewStyle> }) { const th = useTheme(); return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: th.line, alignSelf: 'stretch' }, style]} />; }

export function Row({ title, sub, right, icon, onPress, last, label }: { title: string; sub?: string; right?: ReactNode; icon?: IconName; onPress?: () => void; last?: boolean; label?: string }) {
  const th = useTheme();
  const body = (<>
    {icon ? <Icon name={icon} size={20} color={th.soft} /> : null}
    <View style={{ flex: 1, gap: 4 }}><T v="strong">{title}</T>{sub ? <T v="meta" tone="soft">{sub}</T> : null}</View>
    {right ?? (onPress ? <Icon name="forward" size={16} color={th.faint} /> : null)}
  </>);
  const st: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 70, paddingVertical: 15, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: th.line };
  return onPress ? <Tap onPress={onPress} accessibilityLabel={label ?? [title, sub].filter(Boolean).join(', ')} style={st}>{body}</Tap> : <View style={st}>{body}</View>;
}
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  const th = useTheme(); const k = useSharedValue(on ? 1 : 0); useEffect(() => { k.value = withSpring(on ? 1 : 0, spring.tap); }, [on, k]);
  if (Platform.OS === 'web') return <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} hitSlop={8} onPress={() => { tick(); onChange(!on); }}><View style={[{ width: 48, height: 28, borderRadius: 14, justifyContent: 'center', backgroundColor: on ? th.green : th.dark ? '#34383A' : '#CFCDC2' }, GLIDE]}><View style={[{ width: 24, height: 24, borderRadius: 12, backgroundColor: th.dark ? '#FBF7EC' : '#FFFFFF', transform: [{ translateX: on ? 22 : 2 }] }, GLIDE]} /></View></Pressable>;
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(k.value, [0, 1], [th.dark ? '#34383A' : '#CFCDC2', th.green]) }));
  const knob = useAnimatedStyle(() => ({ width: 24 + 7 * Math.sin(Math.PI * Math.min(1, Math.max(0, k.value))), transform: [{ translateX: 2 + 20 * k.value - 7 * Math.sin(Math.PI * Math.min(1, Math.max(0, k.value))) * k.value }] }));
  return <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} hitSlop={8} onPress={() => { tick(); onChange(!on); }}><Animated.View style={[{ width: 48, height: 28, borderRadius: 14, justifyContent: 'center' }, track]}><Animated.View style={[{ width: 24, height: 24, borderRadius: 12, backgroundColor: th.dark ? '#FBF7EC' : '#FFFFFF' }, knob]} /></Animated.View></Pressable>;
}
const WIDE_TOO = (Platform.OS === 'web' ? { transitionProperty: 'transform, width' } : null) as ViewStyle | null;
/** A row of choices with a gold line that slides to the current one. */
export function Tabs<K extends string>({ items, value, onChange, style }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void; style?: StyleProp<ViewStyle> }) {
  const th = useTheme(); const x = useSharedValue(0); const w = useSharedValue(0); const seen = useSharedValue(0);
  const layouts = useSharedValue<Record<string, [number, number]>>({});
  const [pill, setPill] = useState<[number, number] | null>(null); const web = Platform.OS === 'web'; const place = (k: string, animate: boolean) => { const l = layouts.value[k]; if (!l) return; if (web) { setPill(l); return; } if (animate) { x.value = withSpring(l[0], spring.soft); w.value = withSpring(l[1], spring.soft); } else { x.value = l[0]; w.value = l[1]; } seen.value = 1; };
  useEffect(() => { place(value, true); }, [value]);  // eslint-disable-line react-hooks/exhaustive-deps
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], width: w.value, opacity: seen.value }));
  return (
    <View style={[pane(th, 23), { alignSelf: 'flex-start', maxWidth: '100%', overflow: 'hidden', marginVertical: 6 }, style]} accessibilityRole="tablist">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 3 }}>
        {web ? (pill ? <View style={[{ position: 'absolute', top: 3, bottom: 3, left: 0, borderRadius: 20, backgroundColor: th.greenWash, boxShadow: rim(th), width: pill[1], transform: [{ translateX: pill[0] }] }, GLIDE, WIDE_TOO]} /> : null) : <Animated.View style={[{ position: 'absolute', top: 3, bottom: 3, left: 0, borderRadius: 20, backgroundColor: th.greenWash, boxShadow: rim(th) }, bar]} />}
        {items.map((it) => { const on = it.key === value; return (
          <Pressable key={it.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { tick(); if (!on) soften(() => onChange(it.key)); }} style={{ minHeight: 40, paddingHorizontal: 17, justifyContent: 'center' }}
            onLayout={(e) => { const { x: lx, width } = e.nativeEvent.layout; layouts.value = { ...layouts.value, [it.key]: [lx, width] }; if (on) { if (web) setPill([lx, width]); else { x.value = lx; w.value = width; seen.value = 1; } } }}>
            <T v="label" tone={on ? 'ink' : 'soft'}>{it.label}</T>
          </Pressable>); })}
      </ScrollView>
    </View>
  );
}
export function Choice<K extends string | number>({ items, value, onChange }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const th = useTheme();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{items.map((it) => { const on = it.key === value; return (
    <Tap key={String(it.key)} accessibilityState={{ selected: on }} accessibilityLabel={it.label} onPress={() => { tick(); onChange(it.key); }} style={{ minHeight: 42, paddingHorizontal: 16, justifyContent: 'center', ...pane(th, 21), ...(on ? { borderColor: th.green, backgroundColor: th.greenWash } : {}) }}><T v="label" tone={on ? 'ink' : 'soft'}>{it.label}</T></Tap>); })}</View>;
}
export function Stepper({ value, onChange, min, max, step = 1, label, format = String }: { value: number; onChange: (n: number) => void; min: number; max: number; step?: number; label: string; format?: (n: number) => string }) {
  const go = (d: number) => { const n = Math.min(max, Math.max(min, +(value + d).toFixed(2))); if (n !== value) { tick(); onChange(n); } };
  return <View style={{ flexDirection: 'row', alignItems: 'center' }}><IconButton name="minus" label={`Decrease ${label}`} onPress={() => go(-step)} disabled={value <= min} size={18} /><T v="strong" style={{ minWidth: 40, textAlign: 'center', fontVariant: ['tabular-nums'] }} accessibilityLabel={`${label} ${format(value)}`}>{format(value)}</T><IconButton name="plus" label={`Increase ${label}`} onPress={() => go(step)} disabled={value >= max} size={18} /></View>;
}
/** `slab` lays the rows on one sheet of glass. */
export function Section({ title, action, children, style, slab }: { slab?: boolean; title: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const th = useTheme(); return <View style={[{ marginTop: sp(12) }, style]}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: sp(3), minHeight: 32 }}><T v="heading" accessibilityRole="header">{title}</T>{action}</View>{slab ? <View style={[pane(th), { paddingHorizontal: 20, paddingVertical: 5, overflow: 'hidden' }]}>{children}</View> : children}</View>;
}
export function TextLink({ title, onPress }: { title: string; onPress: () => void }) { return <Tap onPress={onPress} hitSlop={12} accessibilityLabel={title}><T v="label" tone="gold">{title}</T></Tap>; }

export const TAB_SPACE = 104;
export const PAGE = { dataSet: { page: '1' } } as object, BODY = { dataSet: { body: '1' } } as object;
/** A page settles into place as it opens. If the movement cannot run, the page is simply there. */
const ARRIVE = (Platform.OS === 'web' && !TURNS && typeof matchMedia !== 'undefined' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? { animationName: { from: { opacity: 0, transform: [{ translateY: 18 }, { scale: 0.985 }] }, to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] } }, animationDuration: '420ms', animationTimingFunction: 'ease-out' } : null) as object | null;
export function Page({ children, title, back, right, atmosphere, scroll = true, refSpace = TAB_SPACE, header }: { children: ReactNode; title?: string; back?: boolean; right?: ReactNode; atmosphere?: ReactNode; scroll?: boolean; refSpace?: number; header?: ReactNode }) {
  const th = useTheme(); const ins = useSafeAreaInsets(); const router = useRouter(); const { width } = useWindowDimensions();
  const pad = edge(width);
  const top = (title || back || right) ? (
    <View style={{ paddingTop: ins.top + 6, paddingHorizontal: pad, flexDirection: 'row', alignItems: 'center', minHeight: ins.top + 56 }}>
      {back ? <IconButton name="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginLeft: -6, marginRight: 12, ...pane(th, 22) }} /> : null}
      <View style={{ flex: 1 }}>{title ? <T v={back ? 'heading' : 'title'} accessibilityRole="header" numberOfLines={1}>{title}</T> : null}</View>{right}
    </View>) : null;
  return (
    <View {...PAGE} style={{ flex: 1, backgroundColor: th.bg }}>{atmosphere ?? <Atmosphere scene="marble" veil={0.66} light={[0.85, 0.02]} reach={0.55} density={0.2} pattern={0} />}
      {top}{header ? <View style={{ paddingHorizontal: pad }}>{header}</View> : null}
      <Animated.View {...BODY} style={[{ flex: 1 }, back ? ARRIVE : null]}>{scroll ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, paddingTop: top ? 6 : ins.top + 10, paddingBottom: ins.bottom + refSpace }}>{children}</ScrollView> : <View style={{ flex: 1 }}>{children}</View>}</Animated.View>
    </View>
  );
}
/** Sections side by side on a tablet, one under another on a phone. Each goes into the shorter column, by its `weight`. */
export function Columns({ children, gap = 26, weights = [] }: { children: ReactNode; gap?: number; weights?: number[] }) {
  const { width } = useWindowDimensions(); const list = Children.toArray(children).filter(Boolean); if (width < WIDE) return <>{list}</>;
  const cols: ReactNode[][] = [[], []]; const full = [0, 0]; list.forEach((x, i) => { const c = full[0] <= full[1] ? 0 : 1; cols[c].push(x); full[c] += weights[i] ?? 1; });
  return <View style={{ flexDirection: 'row', gap, alignItems: 'flex-start' }}>{cols.map((c, i) => <View key={i} style={{ flex: 1 }}>{c}</View>)}</View>;
}
export function Empty({ title, line, action }: { title: string; line: string; action?: ReactNode }) {
  return <View style={{ alignItems: 'center', paddingVertical: sp(12), paddingHorizontal: sp(5), gap: 8 }}><Khatam size={58} /><T v="heading" center style={{ marginTop: 10 }}>{title}</T><T tone="soft" center>{line}</T>{action ? <View style={{ marginTop: 12 }}>{action}</View> : null}</View>;
}
import Svg, { Circle, Path } from 'react-native-svg';
/** Two squares, one turned an eighth: the figure behind every pattern in the app. */
export function Khatam({ size = 40, color, children, width = 1.2 }: { size?: number; color?: string; children?: ReactNode; width?: number }) {
  const th = useTheme(); const c = color ?? th.gold;
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><Svg width={size} height={size} viewBox="-50 -50 100 100" style={StyleSheet.absoluteFill}><Path d={star(33)} fill="none" stroke={c} strokeWidth={(width * 100) / size} strokeLinejoin="miter" /><Path d={star(27)} fill="none" stroke={c} strokeOpacity={0.45} strokeWidth={(width * 60) / size} />{children ? null : <Circle r={9} fill="none" stroke={c} strokeWidth={(width * 80) / size} />}</Svg>{children}</View>;
}
/** Outline of the union of a square of half-side s and the same square turned 45°. */
export function star(s: number): string {
  const R = s * Math.SQRT2, r = s * Math.SQRT2 * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8); const pts: string[] = [];
  for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8; const d = k % 2 ? r : R; pts.push(`${(d * Math.cos(a)).toFixed(2)} ${(d * Math.sin(a)).toFixed(2)}`); }
  return `M${pts.join('L')}Z`;
}
export const styles = (th: Theme) => ({ field: { minHeight: 52, ...(pane(th, 16) as TextStyle), paddingHorizontal: 14, color: th.ink, fontFamily: F.ui, fontSize: 16 } as TextStyle });
