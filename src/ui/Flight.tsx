import { type ComponentRef, type RefObject, useEffect, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, ReduceMotion, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { TURNS } from './go';
import { F, spring, useTheme } from '../design/theme';

/** Carries a name from the row it was tapped on to its place in the next screen, so the eye never loses it. */
interface Plan { text: string; x: number; y: number; w: number; h: number; size: number; toY: number; toSize: number; font: string; id: number }
let send: ((p: Plan) => void) | null = null;
export function fly(ref: RefObject<ComponentRef<typeof View> | null>, text: string, o: { size: number; toY: number; toSize: number; font?: string }, go: () => void) {
  const node = ref.current; if (TURNS || !node || !send) { go(); return; }
  node.measureInWindow((x, y, w, h) => { if (w > 0) send?.({ text, x, y, w, h, id: Date.now(), font: o.font ?? F.quran, ...o }); go(); });
}
export function FlightLayer() {
  const [p, setP] = useState<Plan | null>(null); useEffect(() => { send = setP; return () => { send = null; }; }, []);
  return p ? <Traveller key={p.id} p={p} onEnd={() => setP(null)} /> : null;
}
function Traveller({ p, onEnd }: { p: Plan; onEnd: () => void }) {
  const th = useTheme(); const { width } = useWindowDimensions(); const k = useSharedValue(0); const o = useSharedValue(1);
  useEffect(() => { k.value = withSpring(1, { ...spring.soft, reduceMotion: ReduceMotion.System }); o.value = withDelay(430, withTiming(0, { duration: 200, easing: Easing.out(Easing.quad) }, () => scheduleOnRN(onEnd))); }, []);  // eslint-disable-line react-hooks/exhaustive-deps
  const s = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateX: interpolate(k.value, [0, 1], [p.x + p.w / 2 - width / 2, 0]) }, { translateY: interpolate(k.value, [0, 1], [p.y + p.h / 2, p.toY]) - 60 }, { scale: interpolate(k.value, [0, 1], [p.size / p.toSize, 1]) }] }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 60 }]}><Animated.Text style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: 120, textAlign: 'center', textAlignVertical: 'center', lineHeight: 120, fontFamily: p.font, fontSize: p.toSize, color: th.goldBright }, s]}>{p.text}</Animated.Text></Animated.View>;
}
