import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import { Children, type ReactNode, useEffect } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle, useWindowDimensions } from 'react-native';
import Animated, { cubicBezier, interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useSettings } from '../state/settings';
import { F, sp, spring, useTheme, type Theme, W, edge, WIDE } from '../design/theme';
import { Icon, type IconName } from './Icon';
import { Atmosphere } from '../design/Atmosphere';
import { bends } from '../design/bend';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'strong' | 'label' | 'meta' | 'read' | 'arabic' | 'figure';
const V: Record<Variant, TextStyle> = {
  display: { fontFamily: F.display, fontWeight: W.bold, fontSize: 33, lineHeight: 40, letterSpacing: -0.6 },
  title: { fontFamily: F.display, fontWeight: W.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  heading: { fontFamily: F.display, fontWeight: W.semi, fontSize: 19, lineHeight: 25, letterSpacing: -0.25 },
  body: { fontFamily: F.ui, fontSize: 16, lineHeight: 23, letterSpacing: -0.1 },
  strong: { fontFamily: F.uiMedium, fontWeight: W.semi, fontSize: 16, lineHeight: 22, letterSpacing: -0.15 },
  label: { fontFamily: F.uiMedium, fontWeight: W.medium, fontSize: 14, lineHeight: 19, letterSpacing: -0.05 },
  meta: { fontFamily: F.ui, fontSize: 13, lineHeight: 18 },
  read: { fontFamily: F.read, fontSize: 16.5, lineHeight: 26, letterSpacing: -0.1 },
  arabic: { fontFamily: F.quran, fontSize: 26, lineHeight: 48, writingDirection: 'rtl', textAlign: 'right' },
  figure: { fontFamily: F.display, fontWeight: W.bold, fontSize: 32, lineHeight: 38, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
};
type Tone = 'ink' | 'soft' | 'faint' | 'gold' | 'error' | 'quran';
export function T({ v = 'body', tone = 'ink', style, center, ...p }: TextProps & { v?: Variant; tone?: Tone; center?: boolean }) {
  const th = useTheme();
  return <Text maxFontSizeMultiplier={v === 'display' || v === 'arabic' ? 1.3 : 1.7} {...p} style={[V[v], { color: th[tone] }, center && { textAlign: 'center' }, style]} />;
}

export const tick = () => { if (useSettings.getState().haptics && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };
export const thud = () => { if (useSettings.getState().haptics && Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {}); };

/** Any tappable thing. Gives slightly under the finger and settles with a spring. */
const AP = Animated.createAnimatedComponent(Pressable);
export function Tap({ style, scale = 0.97, onPressIn, onPressOut, ...p }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scale?: number }) {
  const k = useSharedValue(0);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: 1 - k.value * (1 - scale) }], opacity: 1 - 0.12 * k.value }));
  return <AP accessibilityRole="button" {...p} onPressIn={(e) => { k.value = withSpring(1, spring.tap); onPressIn?.(e); }} onPressOut={(e) => { k.value = withSpring(0, spring.tap); onPressOut?.(e); }} style={[style, a]} />;
}

export function Button({ title, onPress, kind = 'primary', icon, busy, disabled, style }: { title: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'plain' | 'danger'; icon?: IconName; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const th = useTheme(); const c = kind === 'primary' ? th.onGold : kind === 'danger' ? th.error : kind === 'plain' ? th.gold : th.ink;
  return (
    <Tap disabled={disabled || busy} onPress={onPress} accessibilityLabel={title} accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={[{ minHeight: 50, paddingHorizontal: kind === 'plain' ? 0 : 20, borderRadius: 25, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1 },
        kind === 'primary' && drop(th, 25), (kind === 'quiet' || kind === 'danger') && pane(th, 25), style]}>
      {busy ? <ActivityIndicator size="small" color={c} /> : icon ? <Icon name={icon} size={18} color={c} /> : null}
      <Text style={{ fontFamily: F.uiBold, fontWeight: W.semi, fontSize: 16, letterSpacing: -0.2, color: c }}>{title}</Text>
    </Tap>
  );
}
export function IconButton({ name, label, onPress, size = 22, color, filled, style, disabled }: { name: IconName; label: string; onPress: () => void; size?: number; color?: string; filled?: boolean; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  const th = useTheme();
  return <Tap onPress={onPress} disabled={disabled} accessibilityLabel={label} hitSlop={6} scale={0.9} style={[{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1 }, style]}><Icon name={name} size={size} color={color ?? th.ink} filled={filled} /></Tap>;
}

const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable();
/** Liquid Glass where the system has it, blur on earlier iOS, and a deep translucent surface with a lit edge on Android. */
/** Light caught on the rim of a piece of glass: bright above, faint below, and a soft shadow under anything that floats. */
export const rim = (dark: boolean, float?: boolean) => [
  ...(dark ? ['inset 0px 0.5px 0.5px rgba(255,255,255,0.38)', 'inset 0px -0.5px 0.5px rgba(255,255,255,0.10)', 'inset 0px 10px 20px -14px rgba(255,255,255,0.16)'] : ['inset 0px 1px 1px rgba(255,255,255,1)', 'inset 0px -1px 1px rgba(255,255,255,0.55)', 'inset 0px 12px 22px -12px rgba(255,255,255,0.95)']),
  ...(float ? [dark ? '0px 12px 36px -8px rgba(0,0,0,0.55)' : '0px 12px 36px -10px rgba(20,60,48,0.22)', dark ? '0px 1px 2px rgba(0,0,0,0.3)' : '0px 1px 2px rgba(20,60,48,0.07)'] : dark ? [] : ['0px 6px 22px -12px rgba(20,60,48,0.20)', '0px 0px 1px rgba(20,60,48,0.16)'])].join(', ');
const BEND = Platform.OS === 'web' && bends();
/** Glass that floats over what is behind it: it blurs, bends and brightens it. Real Liquid Glass where the phone has it. */
export function Glass({ children, style, radius = 22, tint }: { children: ReactNode; style?: StyleProp<ViewStyle>; radius?: number; tint?: string }) {
  const th = useTheme(); const shape: ViewStyle = { borderRadius: radius, borderCurve: 'continuous', overflow: 'hidden' };
  if (liquid) return <GlassView glassEffectStyle="regular" isInteractive tintColor={tint} colorScheme={th.dark ? 'dark' : 'light'} style={[shape, style]}>{children}</GlassView>;
  const edge: ViewStyle = { boxShadow: rim(th.dark, true), borderWidth: StyleSheet.hairlineWidth, borderColor: th.glassEdge };
  if (Platform.OS === 'ios') return <View style={[shape, edge, style]}><BlurView intensity={48} tint={th.dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'} style={StyleSheet.absoluteFill} />{children}</View>;
  if (Platform.OS === 'web') { const f = `${BEND ? 'url(#bend) ' : ''}blur(${BEND ? 9 : 20}px) saturate(1.9) brightness(${th.dark ? 1.15 : 1.05})`; return <View style={[shape, edge, { backgroundColor: tint ?? (th.dark ? 'rgba(34,42,40,0.44)' : 'rgba(255,255,255,0.46)'), backdropFilter: f, WebkitBackdropFilter: f } as ViewStyle, style]}>{children}</View>; }
  return <View style={[shape, edge, { backgroundColor: th.glass }, style]}>{children}</View>;
}
/** Glass that lies on the page. The light behind it is already soft, so it needs no blur, and long lists stay quick. */
export const pane = (th: Theme, r = th.r): ViewStyle => ({ borderRadius: r, borderCurve: 'continuous', backgroundColor: th.dark ? 'rgba(255,255,255,0.065)' : 'rgba(255,255,255,0.56)', borderWidth: StyleSheet.hairlineWidth, borderColor: th.glassEdge, boxShadow: rim(th.dark) });
/** A drop of coloured glass, for the thing on the screen to press. */
export const drop = (th: Theme, r: number): ViewStyle => ({ borderRadius: r, borderCurve: 'continuous', backgroundColor: th.gold, boxShadow: `inset 0px 1px 0.5px rgba(255,255,255,${th.dark ? 0.55 : 0.38}), inset 0px 14px 18px -12px rgba(255,255,255,${th.dark ? 0.35 : 0.24}), 0px 8px 22px -10px ${th.dark ? 'rgba(0,0,0,0.5)' : 'rgba(11,117,87,0.45)'}` });

export function Rule({ style }: { style?: StyleProp<ViewStyle> }) { const th = useTheme(); return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: th.line, alignSelf: 'stretch' }, style]} />; }

export function Row({ title, sub, right, icon, onPress, last, label }: { title: string; sub?: string; right?: ReactNode; icon?: IconName; onPress?: () => void; last?: boolean; label?: string }) {
  const th = useTheme();
  const body = (<>
    {icon ? <Icon name={icon} size={20} color={th.soft} /> : null}
    <View style={{ flex: 1, gap: 2 }}><T v="strong">{title}</T>{sub ? <T v="meta" tone="soft">{sub}</T> : null}</View>
    {right ?? (onPress ? <Icon name="forward" size={16} color={th.faint} /> : null)}
  </>);
  const st: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, paddingVertical: 11, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: th.line };
  return onPress ? <Tap onPress={onPress} accessibilityLabel={label ?? [title, sub].filter(Boolean).join(', ')} style={st}>{body}</Tap> : <View style={st}>{body}</View>;
}
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  const th = useTheme(); const k = useSharedValue(on ? 1 : 0); useEffect(() => { k.value = withSpring(on ? 1 : 0, spring.tap); }, [on, k]);
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(k.value, [0, 1], [th.dark ? '#34383A' : '#CFCDC2', th.green]) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: 2 + 20 * k.value }] }));
  return <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} hitSlop={8} onPress={() => { tick(); onChange(!on); }}><Animated.View style={[{ width: 48, height: 28, borderRadius: 14, justifyContent: 'center' }, track]}><Animated.View style={[{ width: 24, height: 24, borderRadius: 12, backgroundColor: th.dark ? '#FBF7EC' : '#FFFFFF' }, knob]} /></Animated.View></Pressable>;
}
/** A row of choices with a gold line that slides to the current one. */
export function Tabs<K extends string>({ items, value, onChange, style }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void; style?: StyleProp<ViewStyle> }) {
  const th = useTheme(); const x = useSharedValue(0); const w = useSharedValue(0); const seen = useSharedValue(0);
  const layouts = useSharedValue<Record<string, [number, number]>>({});
  const place = (k: string, animate: boolean) => { const l = layouts.value[k]; if (!l) return; if (animate) { x.value = withSpring(l[0], spring.soft); w.value = withSpring(l[1], spring.soft); } else { x.value = l[0]; w.value = l[1]; } seen.value = 1; };
  useEffect(() => { place(value, true); }, [value]);  // eslint-disable-line react-hooks/exhaustive-deps
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], width: w.value, opacity: seen.value }));
  return (
    <View style={[pane(th, 23), { alignSelf: 'flex-start', maxWidth: '100%', overflow: 'hidden', marginVertical: 6 }, style]} accessibilityRole="tablist">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 3 }}>
        <Animated.View style={[{ position: 'absolute', top: 3, bottom: 3, left: 0, borderRadius: 20, backgroundColor: th.greenWash, boxShadow: rim(th.dark) }, bar]} />
        {items.map((it) => { const on = it.key === value; return (
          <Pressable key={it.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { tick(); onChange(it.key); }} style={{ minHeight: 40, paddingHorizontal: 17, justifyContent: 'center' }}
            onLayout={(e) => { const { x: lx, width } = e.nativeEvent.layout; layouts.value = { ...layouts.value, [it.key]: [lx, width] }; if (on) { x.value = lx; w.value = width; seen.value = 1; } }}>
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
  const th = useTheme(); return <View style={[{ marginTop: sp(9) }, style]}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: sp(2), minHeight: 32 }}><T v="heading" accessibilityRole="header">{title}</T>{action}</View>{slab ? <View style={[pane(th), { paddingHorizontal: 16, paddingVertical: 3, overflow: 'hidden' }]}>{children}</View> : children}</View>;
}
export function TextLink({ title, onPress }: { title: string; onPress: () => void }) { return <Tap onPress={onPress} hitSlop={12} accessibilityLabel={title}><T v="label" tone="gold">{title}</T></Tap>; }

export const TAB_SPACE = 104;
/** A page glides in from the side it came from, on the same easing as a phone's own screens. If movement is reduced, it is simply there. */
const MOVES = Platform.OS === 'web' && typeof matchMedia !== 'undefined' && !matchMedia('(prefers-reduced-motion: reduce)').matches; const GLIDE = cubicBezier(0.22, 0.9, 0.24, 1);
export const ARRIVE = (MOVES ? { animationName: { from: { opacity: 0, transform: [{ translateX: 44 }] }, to: { opacity: 1, transform: [{ translateX: 0 }] } }, animationDuration: '460ms', animationTimingFunction: GLIDE } : null) as object | null;
export const RISE = (MOVES ? { animationName: { from: { opacity: 0, transform: [{ translateY: 70 }, { scale: 0.97 }] }, to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] } }, animationDuration: '520ms', animationTimingFunction: GLIDE } : null) as object | null;
export function Page({ children, title, back, right, atmosphere, scroll = true, refSpace = TAB_SPACE, header }: { children: ReactNode; title?: string; back?: boolean; right?: ReactNode; atmosphere?: ReactNode; scroll?: boolean; refSpace?: number; header?: ReactNode }) {
  const th = useTheme(); const ins = useSafeAreaInsets(); const router = useRouter(); const { width } = useWindowDimensions();
  const pad = edge(width);
  const top = (title || back || right) ? (
    <View style={{ paddingTop: ins.top + 6, paddingHorizontal: pad, flexDirection: 'row', alignItems: 'center', minHeight: ins.top + 56 }}>
      {back ? <IconButton name="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginLeft: -6, marginRight: 12, ...pane(th, 22) }} /> : null}
      <View style={{ flex: 1 }}>{title ? <T v={back ? 'heading' : 'display'} accessibilityRole="header" numberOfLines={1}>{title}</T> : null}</View>{right}
    </View>) : null;
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>{atmosphere ?? <Atmosphere scene="marble" veil={0.66} light={[0.85, 0.02]} reach={0.55} density={0.2} pattern={0} />}
      {top}{header ? <View style={{ paddingHorizontal: pad }}>{header}</View> : null}
      <Animated.View style={[{ flex: 1 }, back ? ARRIVE : null]}>{scroll ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, paddingTop: top ? 6 : ins.top + 10, paddingBottom: ins.bottom + refSpace }}>{children}</ScrollView> : <View style={{ flex: 1 }}>{children}</View>}</Animated.View>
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
export const styles = (th: Theme) => ({ field: { minHeight: 52, ...(pane(th, 20) as TextStyle), paddingHorizontal: 14, color: th.ink, fontFamily: F.ui, fontSize: 16, outlineColor: th.gold, outlineWidth: 0 } as TextStyle });
