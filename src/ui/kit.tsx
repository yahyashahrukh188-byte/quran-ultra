import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import { type ReactNode, useEffect } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle, useWindowDimensions } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useSettings } from '../state/settings';
import { F, GUTTER, MEASURE, sp, spring, useTheme, type Theme } from '../design/theme';
import { Icon, type IconName } from './Icon';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'strong' | 'label' | 'meta' | 'read' | 'arabic' | 'figure';
const V: Record<Variant, TextStyle> = {
  display: { fontFamily: F.display, fontSize: 36, lineHeight: 43, letterSpacing: 0.1 },
  title: { fontFamily: F.display, fontSize: 25, lineHeight: 32 },
  heading: { fontFamily: F.display, fontSize: 19, lineHeight: 26, letterSpacing: 0.1 },
  body: { fontFamily: F.ui, fontSize: 15.5, lineHeight: 23 },
  strong: { fontFamily: F.uiMedium, fontSize: 15.5, lineHeight: 22 },
  label: { fontFamily: F.uiMedium, fontSize: 14, lineHeight: 19 },
  meta: { fontFamily: F.ui, fontSize: 13, lineHeight: 18 },
  read: { fontFamily: F.read, fontSize: 17, lineHeight: 26 },
  arabic: { fontFamily: F.quran, fontSize: 26, lineHeight: 48, writingDirection: 'rtl', textAlign: 'right' },
  figure: { fontFamily: F.display, fontSize: 30, lineHeight: 36, fontVariant: ['lining-nums'] },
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
export function Tap({ style, scale = 0.985, onPressIn, onPressOut, ...p }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scale?: number }) {
  const k = useSharedValue(0);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: 1 - k.value * (1 - scale) }], opacity: 1 - 0.28 * k.value }));
  return <AP accessibilityRole="button" {...p} onPressIn={(e) => { k.value = withSpring(1, spring.tap); onPressIn?.(e); }} onPressOut={(e) => { k.value = withSpring(0, spring.tap); onPressOut?.(e); }} style={[style, a]} />;
}

export function Button({ title, onPress, kind = 'primary', icon, busy, disabled, style }: { title: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'plain' | 'danger'; icon?: IconName; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const th = useTheme(); const c = kind === 'primary' ? th.onGold : kind === 'danger' ? th.error : kind === 'plain' ? th.gold : th.ink;
  return (
    <Tap disabled={disabled || busy} onPress={onPress} accessibilityLabel={title} accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={[{ minHeight: 50, paddingHorizontal: kind === 'plain' ? 0 : 20, borderRadius: Math.min(25, th.r * 0.8), flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1 },
        kind === 'primary' && { backgroundColor: th.gold }, (kind === 'quiet' || kind === 'danger') && { borderWidth: StyleSheet.hairlineWidth * 2, borderColor: th.line }, style]}>
      {busy ? <ActivityIndicator size="small" color={c} /> : icon ? <Icon name={icon} size={18} color={c} /> : null}
      <Text style={{ fontFamily: F.uiBold, fontSize: 15, color: c }}>{title}</Text>
    </Tap>
  );
}
export function IconButton({ name, label, onPress, size = 22, color, filled, style, disabled }: { name: IconName; label: string; onPress: () => void; size?: number; color?: string; filled?: boolean; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  const th = useTheme();
  return <Tap onPress={onPress} disabled={disabled} accessibilityLabel={label} hitSlop={6} scale={0.9} style={[{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1 }, style]}><Icon name={name} size={size} color={color ?? th.ink} filled={filled} /></Tap>;
}

const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable();
/** Liquid Glass where the system has it, blur on earlier iOS, and a deep translucent surface with a lit edge on Android. */
export function Glass({ children, style, radius = 22 }: { children: ReactNode; style?: StyleProp<ViewStyle>; radius?: number }) {
  const th = useTheme(); const shape: ViewStyle = { borderRadius: radius, borderCurve: 'continuous', overflow: 'hidden' };
  if (liquid) return <GlassView glassEffectStyle="regular" colorScheme={th.dark ? 'dark' : 'light'} style={[shape, style]}>{children}</GlassView>;
  if (Platform.OS === 'ios') return <View style={[shape, { borderWidth: StyleSheet.hairlineWidth, borderColor: th.glassEdge }, style]}><BlurView intensity={48} tint={th.dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'} style={StyleSheet.absoluteFill} />{children}</View>;
  return <View style={[shape, { backgroundColor: th.glass, borderWidth: 1, borderColor: th.glassEdge }, Platform.OS === 'web' && ({ backgroundColor: th.glass.replace(/0\.9\d\)/, '0.72)'), backdropFilter: 'blur(22px) saturate(1.3)' } as ViewStyle), style]}>{children}</View>;
}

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
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(k.value, [0, 1], [th.dark ? '#34343A' : '#CFCABD', th.gold]) }));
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
    <View style={[{ borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: th.line }, style]} accessibilityRole="tablist">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 26 }}>
        {items.map((it) => { const on = it.key === value; return (
          <Pressable key={it.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { tick(); onChange(it.key); }} style={{ minHeight: 44, justifyContent: 'center' }}
            onLayout={(e) => { const { x: lx, width } = e.nativeEvent.layout; layouts.value = { ...layouts.value, [it.key]: [lx, width] }; if (on) { x.value = lx; w.value = width; seen.value = 1; } }}>
            <T v="label" tone={on ? 'ink' : 'faint'}>{it.label}</T>
          </Pressable>); })}
        <Animated.View style={[{ position: 'absolute', bottom: 0, left: 0, height: 2, backgroundColor: th.gold }, bar]} />
      </ScrollView>
    </View>
  );
}
export function Choice<K extends string | number>({ items, value, onChange }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const th = useTheme();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{items.map((it) => { const on = it.key === value; return (
    <Tap key={String(it.key)} accessibilityState={{ selected: on }} accessibilityLabel={it.label} onPress={() => { tick(); onChange(it.key); }} style={{ minHeight: 42, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 21, borderWidth: 1, borderColor: on ? th.gold : th.line, backgroundColor: on ? th.wash : 'transparent' }}><T v="label" tone={on ? 'gold' : 'soft'}>{it.label}</T></Tap>); })}</View>;
}
export function Stepper({ value, onChange, min, max, step = 1, label, format = String }: { value: number; onChange: (n: number) => void; min: number; max: number; step?: number; label: string; format?: (n: number) => string }) {
  const go = (d: number) => { const n = Math.min(max, Math.max(min, +(value + d).toFixed(2))); if (n !== value) { tick(); onChange(n); } };
  return <View style={{ flexDirection: 'row', alignItems: 'center' }}><IconButton name="minus" label={`Decrease ${label}`} onPress={() => go(-step)} disabled={value <= min} size={18} /><T v="strong" style={{ minWidth: 40, textAlign: 'center', fontVariant: ['tabular-nums'] }} accessibilityLabel={`${label} ${format(value)}`}>{format(value)}</T><IconButton name="plus" label={`Increase ${label}`} onPress={() => go(step)} disabled={value >= max} size={18} /></View>;
}
export function Section({ title, action, children, style }: { title: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ marginTop: sp(9) }, style]}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: sp(2), minHeight: 32 }}><T v="heading" accessibilityRole="header">{title}</T>{action}</View>{children}</View>;
}
export function TextLink({ title, onPress }: { title: string; onPress: () => void }) { return <Tap onPress={onPress} hitSlop={12} accessibilityLabel={title}><T v="label" tone="gold">{title}</T></Tap>; }

export const TAB_SPACE = 104;
export function Page({ children, title, back, right, atmosphere, scroll = true, refSpace = TAB_SPACE, header }: { children: ReactNode; title?: string; back?: boolean; right?: ReactNode; atmosphere?: ReactNode; scroll?: boolean; refSpace?: number; header?: ReactNode }) {
  const th = useTheme(); const ins = useSafeAreaInsets(); const router = useRouter(); const { width } = useWindowDimensions();
  const pad = Math.max(GUTTER, (width - MEASURE) / 2);
  const top = (title || back || right) ? (
    <View style={{ paddingTop: ins.top + 6, paddingHorizontal: pad, flexDirection: 'row', alignItems: 'center', minHeight: ins.top + 56 }}>
      {back ? <IconButton name="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginLeft: -12, marginRight: 2 }} /> : null}
      <View style={{ flex: 1 }}>{title ? <T v={back ? 'heading' : 'title'} accessibilityRole="header" numberOfLines={1}>{title}</T> : null}</View>{right}
    </View>) : null;
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>{atmosphere}
      {top}{header ? <View style={{ paddingHorizontal: pad }}>{header}</View> : null}
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, paddingTop: top ? 6 : ins.top + 10, paddingBottom: ins.bottom + refSpace }}>{children}</ScrollView> : <View style={{ flex: 1 }}>{children}</View>}
    </View>
  );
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
export const styles = (th: Theme) => ({ field: { minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: th.line, backgroundColor: th.dark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.45)', paddingHorizontal: 14, color: th.ink, fontFamily: F.ui, fontSize: 16 } as TextStyle });
