import { memo, useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { darkAt, moonAt, moonPath, skies, sunAt, type Times } from './sky';

const paint = (g: string) => (Platform.OS === 'web' ? { backgroundImage: g } : { experimental_backgroundImage: g }) as object;
const loop = (from: object, to: object, seconds: number, delay = 0, back = true) => ({ animationName: { from, to }, animationDuration: `${seconds}s`, animationDelay: `${delay}s`, animationIterationCount: 'infinite', animationDirection: back ? 'alternate' : 'normal', animationTimingFunction: back ? 'ease-in-out' : 'linear' }) as object;
const clamp = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
// Fixed places, so the sky is the same each time it is opened.
const rnd = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const STARS = Array.from({ length: 66 }, (_, i) => ({ x: rnd(i + 1) * 400, y: rnd(i + 101) ** 1.25 * 230, r: 0.45 + rnd(i + 201) ** 4 * 1.25, o: 0.35 + rnd(i + 301) * 0.65, g: i % 3 }));
const MOTES = Array.from({ length: 9 }, (_, i) => ({ x: (rnd(i + 401) - 0.5) * 190, y: rnd(i + 501) * 70, s: 1.6 + rnd(i + 601) * 1.8, d: 5 + rnd(i + 701) * 5, w: -rnd(i + 801) * 9 }));

/**
 * The sky over the prayer times. The sun crosses it from sunrise to Maghrib and the moon through the night, where the time puts them.
 * `minute` moves the whole scene, and changing it glides there. Only opacity and position move, so it stays smooth on a phone.
 */
export const Sky = memo(function Sky({ times, minute, hijriDay, mini, children, style }: { times: Times; minute: number; hijriDay: number; mini?: boolean; children?: ReactNode; style?: ViewStyle }) {
  const still = useReducedMotion(); const id = useId().replace(/[^a-z0-9]/gi, ''); const [box, setBox] = useState({ w: 0, h: 0 }); const layers = useMemo(() => skies(times), [times]);
  const m = useSharedValue(still ? minute : Math.max(0, minute - (mini ? 0 : 150)));
  useEffect(() => { m.value = still ? minute : withDelay(m.value === minute ? 0 : 60, withTiming(minute, { duration: 1900, easing: Easing.bezier(0.3, 0, 0.15, 1) })); }, [minute, still, m]);
  const { w, h } = box; const horizon = h * (mini ? 0.62 : 0.60); const rise = horizon - (mini ? 34 : 66); const orb = mini ? 11 : 23; const field = orb * 12;
  const sun = useAnimatedStyle(() => { const k = sunAt(m.value, times); const x = w * (0.12 + 0.76 * k); const y = horizon - Math.sin(Math.PI * Math.max(-0.4, Math.min(1.4, k))) * rise; return { opacity: k > -0.12 && k < 1.12 ? 1 : 0, transform: [{ translateX: x - field / 2 }, { translateY: y - field / 2 }] }; }, [w, h, times]);
  const moon = useAnimatedStyle(() => { const k = moonAt(m.value, times); const x = w * (0.12 + 0.76 * k); const y = horizon - Math.sin(Math.PI * Math.max(-0.4, Math.min(1.4, k))) * rise * 0.94; return { opacity: clamp(darkAt(m.value, times) * 2.4 - 0.9), transform: [{ translateX: x - field / 2 }, { translateY: y - field / 2 }] }; }, [w, h, times]);
  const low = useAnimatedStyle(() => ({ opacity: clamp(1 - Math.sin(Math.PI * clamp(sunAt(m.value, times))) * 1.9) }), [times]);
  const stars = useAnimatedStyle(() => ({ opacity: darkAt(m.value, times) ** 1.4 }), [times]); const day = useAnimatedStyle(() => ({ opacity: 1 - darkAt(m.value, times) }), [times]);
  const clouds = useAnimatedStyle(() => ({ opacity: 0.16 + 0.84 * (1 - darkAt(m.value, times)) }), [times]);
  const gold = useAnimatedStyle(() => { const k = sunAt(m.value, times); return { opacity: k > -0.03 && k < 1.03 ? 0.35 + 0.65 * clamp(1 - Math.sin(Math.PI * clamp(k)) * 0.9) : 0, transform: [{ translateX: w * (0.12 + 0.76 * k) - w / 2 }] }; }, [w, times]);
  const silver = useAnimatedStyle(() => ({ opacity: darkAt(m.value, times), transform: [{ translateX: w * (0.12 + 0.76 * moonAt(m.value, times)) - w / 2 }] }), [w, times]);
  const lit = useMemo(() => moonPath(hijriDay, orb), [hijriDay, orb]); const full = 1 - Math.abs(hijriDay - 14.5) / 15; const move = !still;
  return (
    <View style={[{ overflow: 'hidden', borderCurve: 'continuous', backgroundColor: layers[0].c[1] }, style]} onLayout={(e) => { const l = e.nativeEvent.layout; if (Math.abs(l.width - w) > 1 || Math.abs(l.height - h) > 1) setBox({ w: l.width, h: l.height }); }}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
        {layers.map((l, i) => <Shade key={i} m={m} from={i ? layers[i - 1].at : -1} to={l.at} until={layers[i + 1]?.at ?? 99999} c={l.c} />)}
        {w ? <>
          <Animated.View style={[StyleSheet.absoluteFill, stars]}>{[0, 1, 2].map((g) => <Animated.View key={g} style={[StyleSheet.absoluteFill, move && loop({ opacity: 1 }, { opacity: 0.35 }, 2.6 + g * 1.3, -g)]}><Svg width="100%" height={horizon + 20} viewBox="0 0 400 240" preserveAspectRatio="xMidYMin slice">{STARS.filter((s) => s.g === g && (!mini || s.r > 0.55)).map((s, i) => <Circle key={i} cx={s.x} cy={s.y} r={mini ? s.r * 1.7 : s.r} fill="#F2F6FF" opacity={s.o} />)}</Svg></Animated.View>)}
            {move && !mini ? <Animated.View style={[{ position: 'absolute', left: w * 0.62, top: horizon * 0.12 }, { animationName: { '0%': { opacity: 0, transform: [{ rotate: '154deg' }, { translateX: 0 }] }, '91%': { opacity: 0, transform: [{ rotate: '154deg' }, { translateX: 0 }] }, '93%': { opacity: 1, transform: [{ rotate: '154deg' }, { translateX: 40 }] }, '97%': { opacity: 0, transform: [{ rotate: '154deg' }, { translateX: 170 }] }, '100%': { opacity: 0, transform: [{ rotate: '154deg' }, { translateX: 170 }] } }, animationDuration: '17s', animationIterationCount: 'infinite', animationTimingFunction: 'linear' } as object]}><View style={[{ width: 70, height: 1.5, borderRadius: 1 }, paint('linear-gradient(to right, rgba(255,255,255,0), rgba(255,255,255,0.95))')]} /></Animated.View> : null}</Animated.View>

          <Animated.View style={[{ position: 'absolute', width: field, height: field }, sun]}>
            <Animated.View style={[StyleSheet.absoluteFill, move && loop({ transform: [{ scale: 0.95 }], opacity: 0.85 }, { transform: [{ scale: 1.06 }], opacity: 1 }, 4.5)]}><Glow id={`${id}a`} size={field} stops={[['#FFFBE8', 1, 0], ['#FFF0BE', 0.62, 0.16], ['#FFE09A', 0.24, 0.42], ['#FFD98A', 0, 1]]} /></Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, low]}><Glow id={`${id}b`} size={field} stops={[['#FFE3B0', 1, 0], ['#FFB165', 0.72, 0.16], ['#FF8A5C', 0.30, 0.45], ['#FF7A5C', 0, 1]]} /></Animated.View>
            {mini ? null : <Animated.View style={[StyleSheet.absoluteFill, move && loop({ transform: [{ rotate: '0deg' }] }, { transform: [{ rotate: '360deg' }] }, 110, 0, false)]}><Rays id={`${id}r`} size={field} orb={orb} /></Animated.View>}
            <Svg width={field} height={field} style={StyleSheet.absoluteFill}><Defs><RadialGradient id={`${id}s`} cx="42%" cy="38%" r="70%"><Stop offset="0" stopColor="#FFFFFF" /><Stop offset="0.55" stopColor="#FFF6D2" /><Stop offset="1" stopColor="#FFDD8C" /></RadialGradient></Defs><Circle cx={field / 2} cy={field / 2} r={orb} fill={`url(#${id}s)`} /></Svg>
          </Animated.View>

          <Animated.View style={[{ position: 'absolute', width: field, height: field }, moon]}>
            <Animated.View style={[StyleSheet.absoluteFill, move && loop({ transform: [{ scale: 0.92 }], opacity: 0.6 }, { transform: [{ scale: 1.1 }], opacity: 1 }, 5.5)]}><Glow id={`${id}m`} size={field} stops={[['#F4F8FF', 0.55 + 0.3 * full, 0], ['#C9D8F2', 0.34 + 0.2 * full, 0.2], ['#A9BEE6', 0.14, 0.5], ['#A9BEE6', 0, 1]]} /></Animated.View>
            <Svg width={field} height={field} viewBox={`${-field / 2} ${-field / 2} ${field} ${field}`} style={StyleSheet.absoluteFill}><Defs><RadialGradient id={`${id}o`} cx={0} cy={0} r={orb * 1.15} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor="#FFFFFF" /><Stop offset="0.6" stopColor="#EDF2FB" /><Stop offset="1" stopColor="#BFCBE2" /></RadialGradient></Defs>
              <Circle r={orb} fill="#22314F" opacity={0.85} /><G rotation={-18}><Path d={lit} fill={`url(#${id}o)`} />{full > 0.25 ? <G fill="#A9B7D2" opacity={0.42 * full}><Circle cx={orb * 0.3} cy={-orb * 0.32} r={orb * 0.2} /><Circle cx={-orb * 0.12} cy={orb * 0.28} r={orb * 0.27} /><Circle cx={orb * 0.42} cy={orb * 0.36} r={orb * 0.12} /></G> : null}</G></Svg>
          </Animated.View>

          <Animated.View style={[StyleSheet.absoluteFill, clouds]}>{(mini ? [0] : [0, 1, 2]).map((i) => <Animated.View key={i} style={[{ position: 'absolute', top: horizon * [0.42, 0.16, 0.66][i], left: w * [0.42, -0.1, 0.05][i] }, move && loop({ transform: [{ translateX: -w * 0.05 }] }, { transform: [{ translateX: w * [0.1, 0.16, 0.12][i] }] }, [26, 38, 31][i])]}><Cloud id={`${id}c${i}`} w={w * [0.5, 0.44, 0.36][i]} /></Animated.View>)}</Animated.View>

          <Animated.View style={[{ position: 'absolute', left: 0, width: w, top: horizon - h * 0.2, height: h * 0.36 }, gold]}><Pool id={`${id}g`} c="#FFC27A" o={0.6} /></Animated.View>
          <Land id={id} top={horizon} w={w} h={h} day={day} mini={mini} />
          <Animated.View style={[{ position: 'absolute', left: 0, width: w, top: horizon - h * 0.07, height: h * 0.24 }, silver]}><Animated.View style={[StyleSheet.absoluteFill, move && loop({ opacity: 0.45, transform: [{ scaleX: 0.82 }] }, { opacity: 1, transform: [{ scaleX: 1.08 }] }, 5.5)]}><Pool id={`${id}v`} c="#CFDDF8" o={0.26 + 0.16 * full} /></Animated.View>
            {mini || !move ? null : MOTES.map((p, i) => <Animated.View key={i} style={[{ position: 'absolute', left: w / 2 + p.x, top: h * 0.08 + p.y, width: p.s, height: p.s, borderRadius: 2, backgroundColor: '#EEF4FF' }, { animationName: { '0%': { opacity: 0, transform: [{ translateY: 14 }] }, '45%': { opacity: 0.9, transform: [{ translateY: -14 }] }, '100%': { opacity: 0, transform: [{ translateY: -46 }] } }, animationDuration: `${p.d}s`, animationDelay: `${p.w}s`, animationIterationCount: 'infinite', animationTimingFunction: 'linear' } as object]} />)}</Animated.View>
        </> : null}
      </View>
      {children}
    </View>
  );
});
/** One colouring of the sky. Each lies over the one before and fades in as its time comes. */
function Shade({ m, from, to, until, c }: { m: SharedValue<number>; from: number; to: number; until: number; c: [string, string, string] }) {
  const a = useAnimatedStyle(() => ({ opacity: m.value > until + 1 ? 0 : clamp((m.value - from) / (to - from)) }), [from, to, until]); return <Animated.View style={[StyleSheet.absoluteFill, a, paint(`linear-gradient(to bottom, ${c[0]} 0%, ${c[1]} 38%, ${c[2]} 64%)`)]} />;
}
function Glow({ id, size, stops }: { id: string; size: number; stops: [string, number, number][] }) { return <Svg width={size} height={size}><Defs><RadialGradient id={id} cx="50%" cy="50%" r="50%">{stops.map(([c, o, at]) => <Stop key={at} offset={at} stopColor={c} stopOpacity={o} />)}</RadialGradient></Defs><Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} /></Svg>; }
/** Fine needles of light of uneven length that thin out to nothing, more like glare than drawn beams. */
function Rays({ id, size, orb }: { id: string; size: number; orb: number }) { const far = size / 2; return <Svg width={size} height={size} viewBox={`${-far} ${-far} ${size} ${size}`}><Defs><RadialGradient id={id} cx={0} cy={0} r={far} gradientUnits="userSpaceOnUse"><Stop offset="0.12" stopColor="#FFFBEA" stopOpacity={0.42} /><Stop offset="0.4" stopColor="#FFF3CC" stopOpacity={0.13} /><Stop offset="0.9" stopColor="#FFF0C0" stopOpacity={0} /></RadialGradient></Defs>{Array.from({ length: 30 }, (_, i) => { const l = 0.42 + rnd(i + 901) * 0.55; const b = orb * (0.05 + rnd(i + 951) * 0.13); return <Path key={i} d={`M${-b} ${-orb * 0.9}L0 ${-far * l}L${b} ${-orb * 0.9}Z`} fill={`url(#${id})`} transform={`rotate(${i * 12 + rnd(i + 981) * 8})`} />; })}</Svg>; }
function Cloud({ id, w }: { id: string; w: number }) { return <Svg width={w} height={w * 0.34} viewBox="0 0 200 68"><Defs><RadialGradient id={id} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.62} /><Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.26} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></RadialGradient></Defs><Ellipse cx={100} cy={42} rx={100} ry={17} fill={`url(#${id})`} /><Ellipse cx={78} cy={32} rx={46} ry={24} fill={`url(#${id})`} /><Ellipse cx={122} cy={35} rx={42} ry={19} fill={`url(#${id})`} /></Svg>; }
function Pool({ id, c, o }: { id: string; c: string; o: number }) { return <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none"><Defs><RadialGradient id={id} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={c} stopOpacity={o} /><Stop offset="0.5" stopColor={c} stopOpacity={o * 0.34} /><Stop offset="1" stopColor={c} stopOpacity={0} /></RadialGradient></Defs><Ellipse cx={50} cy={50} rx={50} ry={50} fill={`url(#${id})`} /></Svg>; }
const FAR = 'M0 26C60 8 118 16 176 25C240 35 300 6 400 20V200H0Z'; const NEAR = 'M0 62C70 40 132 46 204 62C276 78 332 50 400 44V200H0Z';
/** A small mosque far away: a dome with its hall, and a minaret on each side. */
const MOSQUE = 'M-30 0V-15H-15V-18C-15 -27 -7 -32 0 -38C7 -32 15 -27 15 -18V-15H30V0ZM-41 0V-38L-38.500 -45L-36 -38V0ZM36 0V-38L38.500 -45L41 -38V0ZM-0.500 -44H0.500V-37H-0.500Z';
function Land({ id, top, w, h, day, mini }: { id: string; top: number; w: number; h: number; day: object; mini?: boolean }) {
  const one = (k: string, far: [string, string], near: [string, string]) => <Svg width={w} height={h - top + 30} viewBox="0 0 400 200" preserveAspectRatio="none"><Defs><LinearGradient id={`${id}${k}f`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={far[0]} /><Stop offset="1" stopColor={far[1]} /></LinearGradient><LinearGradient id={`${id}${k}n`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={near[0]} /><Stop offset="1" stopColor={near[1]} /></LinearGradient></Defs><Path d={FAR} fill={`url(#${id}${k}f)`} /><Path d={NEAR} fill={`url(#${id}${k}n)`} /></Svg>;
  const s = mini ? 0.5 : 1; const mosque = (c: string) => <Svg width={90 * s} height={50 * s} viewBox="-45 -47 90 50" style={{ position: 'absolute', left: w * 0.66, top: 22 * ((h - top + 30) / 200) - 42 * s }}><Path d={MOSQUE} fill={c} /></Svg>;
  return <View style={{ position: 'absolute', left: 0, right: 0, top: top - 14, bottom: 0 }}>{mosque('#142641')}{one('x', ['#142641', '#0C1A2E'], ['#0E1D33', '#081120'])}<Animated.View style={[StyleSheet.absoluteFill, day]}>{mosque('#2F7363')}{one('y', ['#2F7363', '#1C5347'], ['#1C594B', '#0B3A2F'])}</Animated.View></View>;
}
