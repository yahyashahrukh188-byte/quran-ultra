import { Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import art from '../../assets/opening.json';

const star = (n: number, step: number, r: number, turn = 0) => { let d = ''; for (let i = 0; i < n; i++) { const p = (k: number) => { const a = (2 * Math.PI * k) / n + turn; return `${r * Math.sin(a)} ${-r * Math.cos(a)}`; }; d += `M${p(i)}L${p((i + step) % n)}`; } return d; };
const HOLE = 27.2; const GOLD = '#D2B072';
/** A star inside a circle is drawn, the name is written inside it as a hand would, and it fades away. The web has the same opening in web/opening.html. A tap skips it. */
export function Splash({ onReady, onDone }: { onReady: () => void; onDone: () => void }) {
  const { width, height } = useWindowDimensions(); const reduced = useReducedMotion(); const draw = useSharedValue(0); const pen = useSharedValue(0); const veil = useSharedValue(1); const done = useRef(false); const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  const shapes = useMemo(() => { const made = (d: string) => Skia.Path.MakeFromSVGString(d)!; const ring = made(`M0 ${-HOLE}A${HOLE} ${HOLE} 0 1 1 -0.01 ${-HOLE}`); return { ring, rings: [made(star(16, 5, 44)), made(star(16, 7, 43.4, Math.PI / 16)), made(star(8, 3, 40.6)), made(star(16, 1, 44))], outline: made(art.outline), pen: made(art.strokes.map((s) => `M${s.map((p) => `${p[0]} ${p[1]}`).join('L')}`).join('')) }; }, []);
  useEffect(() => {
    onReady(); const end = (after: number) => { veil.value = withDelay(after, withTiming(0, { duration: reduced ? 350 : 750, easing: Easing.inOut(Easing.quad) }, (ok) => { if (ok) scheduleOnRN(finish); })); };
    if (reduced) { draw.value = 1; pen.value = 1; end(900); return; } draw.value = withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) }); pen.value = withDelay(1000, withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) })); end(3450);
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  const S = Math.min(width * 0.94, height * 0.62, 620); const [x0, y0, x1, y1] = art.box; const s = (S * 0.445) / (x1 - x0); const cx = width / 2, cy = height * 0.47; const k = S / 100; const fade = useAnimatedStyle(() => ({ opacity: veil.value })); const grow = useDerivedValue(() => [{ translateX: cx }, { translateY: cy }, { scale: k * (0.965 + 0.035 * draw.value + 0.03 * (1 - veil.value)) }, { rotate: (1 - draw.value) * -0.16 }]);
  const skip = () => { cancelAnimation(veil); veil.value = withTiming(0, { duration: 260 }, (ok) => { if (ok) scheduleOnRN(finish); }); };
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#06100E', zIndex: 100 }, fade]}><Pressable style={StyleSheet.absoluteFill} onPress={skip} accessibilityRole="button" accessibilityLabel="Suhuf. Tap to continue.">
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none"><Circle cx={cx} cy={cy} r={S * 0.85} opacity={draw}><RadialGradient c={vec(cx, cy)} r={S * 0.85} colors={['rgba(24,92,70,0.62)', 'rgba(14,58,46,0.34)', 'rgba(6,16,14,0)']} positions={[0, 0.45, 1]} /></Circle>
        <Group transform={grow}><Group clip={shapes.ring} invertClip>{([0.42, 0.24, 0.55, 0.5] as const).map((w, i) => <Path key={i} path={shapes.rings[i]} style="stroke" strokeWidth={w} color={GOLD} opacity={i === 1 ? 0.5 : 0.9} end={draw} />)}</Group><Path path={shapes.ring} style="stroke" strokeWidth={0.7} color="#DDBE82" end={draw} /></Group>
        <Group transform={[{ translateX: cx - (x0 + (x1 - x0) / 2) * s }, { translateY: cy - (y0 + (y1 - y0) * 0.56) * s }, { scale: s }]} clip={shapes.outline}><Path path={shapes.pen} style="stroke" strokeWidth={66} strokeCap="round" strokeJoin="round" end={pen}><LinearGradient start={vec(0, y0)} end={vec(0, y1)} colors={['#FFF4D6', '#EBCF95', '#C79F5A', '#A67C3C']} positions={[0, 0.35, 0.7, 1]} /></Path></Group>
      </Canvas></Pressable></Animated.View>
  );
}
