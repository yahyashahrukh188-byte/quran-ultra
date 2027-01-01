import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Image, Platform, StyleSheet, View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { SHOTS, darkAt, lights, moonAt, placeAt, sunAt, type Light, type Shot, type Times } from './daylight';

/** Rendered once with real light: sunlight scattered by air, clouds lit through their depth, and dunes in the shadow of one another. See scripts/sky. */
const PICTURES: Record<Shot | 'soft', Record<Light, ImageSourcePropType>> = {
  port: { night: require('../../assets/prayer/p-night.jpg'), dawn: require('../../assets/prayer/p-dawn.jpg'), sunrise: require('../../assets/prayer/p-sunrise.jpg'), morning: require('../../assets/prayer/p-morning.jpg'), noon: require('../../assets/prayer/p-noon.jpg'), asr: require('../../assets/prayer/p-asr.jpg'), golden: require('../../assets/prayer/p-golden.jpg'), sunset: require('../../assets/prayer/p-sunset.jpg'), dusk: require('../../assets/prayer/p-dusk.jpg') },
  land: { night: require('../../assets/prayer/l-night.jpg'), dawn: require('../../assets/prayer/l-dawn.jpg'), sunrise: require('../../assets/prayer/l-sunrise.jpg'), morning: require('../../assets/prayer/l-morning.jpg'), noon: require('../../assets/prayer/l-noon.jpg'), asr: require('../../assets/prayer/l-asr.jpg'), golden: require('../../assets/prayer/l-golden.jpg'), sunset: require('../../assets/prayer/l-sunset.jpg'), dusk: require('../../assets/prayer/l-dusk.jpg') },
  soft: { night: require('../../assets/prayer/s-night.jpg'), dawn: require('../../assets/prayer/s-dawn.jpg'), sunrise: require('../../assets/prayer/s-sunrise.jpg'), morning: require('../../assets/prayer/s-morning.jpg'), noon: require('../../assets/prayer/s-noon.jpg'), asr: require('../../assets/prayer/s-asr.jpg'), golden: require('../../assets/prayer/s-golden.jpg'), sunset: require('../../assets/prayer/s-sunset.jpg'), dusk: require('../../assets/prayer/s-dusk.jpg') },
  tall: { night: require('../../assets/prayer/t-night.jpg'), dawn: require('../../assets/prayer/t-dawn.jpg'), sunrise: require('../../assets/prayer/t-sunrise.jpg'), morning: require('../../assets/prayer/t-morning.jpg'), noon: require('../../assets/prayer/t-noon.jpg'), asr: require('../../assets/prayer/t-asr.jpg'), golden: require('../../assets/prayer/t-golden.jpg'), sunset: require('../../assets/prayer/t-sunset.jpg'), dusk: require('../../assets/prayer/t-dusk.jpg') },
  wide: { night: require('../../assets/prayer/w-night.jpg'), dawn: require('../../assets/prayer/w-dawn.jpg'), sunrise: require('../../assets/prayer/w-sunrise.jpg'), morning: require('../../assets/prayer/w-morning.jpg'), noon: require('../../assets/prayer/w-noon.jpg'), asr: require('../../assets/prayer/w-asr.jpg'), golden: require('../../assets/prayer/w-golden.jpg'), sunset: require('../../assets/prayer/w-sunset.jpg'), dusk: require('../../assets/prayer/w-dusk.jpg') },
};
/** The Moon as photographed by NASA's Lunar Reconnaissance Orbiter, lit for each day of the Hijri month. */
const MOON = require('../../assets/prayer/moon.png') as ImageSourcePropType;
const web = Platform.OS === 'web'; const paint = (g: string) => (web ? { backgroundImage: g } : { experimental_backgroundImage: g }) as object;
const loop = (from: object, to: object, seconds: number, delay = 0) => ({ animationName: { from, to }, animationDuration: `${seconds}s`, animationDelay: `${delay}s`, animationIterationCount: 'infinite', animationDirection: 'alternate', animationTimingFunction: 'ease-in-out' }) as object;
const clamp = (x: number) => { 'worklet'; return Math.max(0, Math.min(1, x)); };
const SUN = 'radial-gradient(circle, #FFFFFF 0%, #FFFFFF 4.6%, rgba(255,252,240,0.92) 6.2%, rgba(255,244,214,0.50) 11%, rgba(255,234,190,0.22) 21%, rgba(255,226,172,0.08) 38%, rgba(255,222,165,0) 66%)';
const LOW = 'radial-gradient(circle, #FFFFFF 0%, #FFFBEA 4.2%, rgba(255,240,190,0.95) 5.8%, rgba(255,214,130,0.62) 11%, rgba(255,184,96,0.34) 22%, rgba(255,160,80,0.14) 40%, rgba(255,150,80,0) 68%)';
const HALO = 'radial-gradient(circle, rgba(214,226,255,0.42) 0%, rgba(190,208,250,0.20) 18%, rgba(170,192,245,0.07) 42%, rgba(160,185,240,0) 68%)';
const STARS = [[8, 12, 0], [19, 26, 1.7], [31, 8, 0.6], [44, 19, 2.4], [57, 7, 1.1], [68, 24, 3], [79, 13, 0.3], [91, 29, 2], [26, 41, 1.3], [72, 42, 2.7]];

/**
 * The real sky over the day's prayers. The sun crosses it from sunrise to Maghrib and the moon through the night, in the place the time gives them,
 * and the light on the clouds and the sand comes from where they are. Changing `minute` lets time run to it.
 */
export const Sky = memo(function Sky({ times, minute, hijriDay, all, fill, children, style }: { /** Fills the screen behind a page: `clear` to be looked at, `soft` to be read on. */ fill?: 'clear' | 'soft'; times: Times; minute: number; hijriDay: number; /** Keep every light ready, for a page where time can be moved. */ all?: boolean; children?: ReactNode; style?: ViewStyle }) {
  const still = useReducedMotion(); const [box, setBox] = useState({ w: 0, h: 0 }); const list = useMemo(() => lights(times), [times]); const { w, h } = box; const shot: Shot = fill ? (w > h ? 'land' : 'port') : w / Math.max(1, h) > 1.32 ? 'wide' : 'tall'; const s = SHOTS[shot]; const soft = fill === 'soft';
  const m = useSharedValue(still ? minute : minute); useEffect(() => { m.value = still ? minute : withDelay(m.value === minute ? 0 : 40, withTiming(minute, { duration: Math.abs(m.value - minute) > 5 ? 2400 : 600, easing: Easing.bezier(0.4, 0, 0.2, 1) })); }, [minute, still, m]);
  // Only the lights either side of now are loaded, unless time can be moved.
  const [more, setMore] = useState(false); useEffect(() => { if (!all) return; const t = setTimeout(() => setMore(true), 900); return () => clearTimeout(t); }, [all]); const near = Math.max(0, list.findIndex((l) => l.at > minute) - 1); const now = list.findIndex((l) => l.at > minute) < 0 ? list.length - 1 : near;
  // The picture covers the frame, with the horizon held at the same height whatever the shape.
  const k = Math.max(w / s.w, h / s.h) * (fill ? 1.04 : 1.06); const iw = s.w * k, ih = s.h * k; const left = (w - iw) / 2; const top = fill ? (h - ih) * 0.7 : Math.min(0, Math.max(h - ih, h * (shot === 'wide' ? 0.60 : 0.62) - ih * s.hz)); const field = Math.max(150, Math.min(fill ? 440 : 330, h * 0.92)); const orb = Math.max(26, Math.min(50, h * 0.125)); const ratio = s.w / s.h; const { side, high, fov, hz } = s;
  const pos = (kk: number, up: number) => { 'worklet'; const p = placeAt(kk, side, up, fov, ratio, hz); return { x: left + p.x * iw, y: top + p.y * ih }; };
  const sun = useAnimatedStyle(() => { const a = sunAt(m.value, times); const p = pos(a, high); return { opacity: clamp((a + 0.035) / 0.035) * clamp((1.035 - a) / 0.035), transform: [{ translateX: p.x - field / 2 }, { translateY: p.y - field / 2 }] }; }, [w, h, times, shot]);
  const low = useAnimatedStyle(() => ({ opacity: clamp(1 - Math.sin(Math.PI * clamp(sunAt(m.value, times))) * 2.1) }), [times]); const highSun = useAnimatedStyle(() => ({ opacity: clamp(Math.sin(Math.PI * clamp(sunAt(m.value, times))) * 2.4) }), [times]);
  const moon = useAnimatedStyle(() => { const p = pos(moonAt(m.value, times), fill ? high : high * 0.8); if (fill) p.x = Math.min(w * 0.86, p.x + w * 0.2); return { opacity: clamp(darkAt(m.value, times) * 1.8 - 0.35), transform: [{ translateX: p.x - field / 2 }, { translateY: p.y - field / 2 }] }; }, [w, h, times, shot]);
  const stars = useAnimatedStyle(() => ({ opacity: darkAt(m.value, times) ** 2 }), [times]); const night = darkAt(minute, times) > 0 || all; const cut = top + ih * (hz - (fill ? 0.006 : 0.011)); const full = 1 - Math.abs(hijriDay - 14.5) / 15;
  const frames = (key: string) => list.map((l, i) => (more || Math.abs(i - now) <= 1 ? <Frame key={`${key}${i}`} m={m} from={i ? list[i - 1].at : -1} to={l.at} src={PICTURES[soft ? 'soft' : shot][l.id]} box={{ left, top, width: iw, height: ih }} /> : null));
  return (
    <View style={[{ overflow: 'hidden', borderCurve: 'continuous', backgroundColor: '#1B2540' }, style]} onLayout={(e) => { const l = e.nativeEvent.layout; if (Math.abs(l.width - w) > 1 || Math.abs(l.height - h) > 1) setBox({ w: l.width, h: l.height }); }}>
      {w ? <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
        {/* The air and the clouds drift, slowly enough to be felt more than seen. The ground below stays where it is. */}
        <Animated.View style={[StyleSheet.absoluteFill, !still && loop({ transform: [{ translateX: -iw * 0.018 }] }, { transform: [{ translateX: iw * 0.018 }] }, 70)]}>{frames('a')}</Animated.View>
        {soft ? null : <>{night ? <Animated.View style={[StyleSheet.absoluteFill, stars]}>{STARS.map(([x, y, d], i) => <Animated.View key={i} style={[{ position: 'absolute', left: (x / 100) * w, top: (y / 100) * h, width: i % 3 ? 1.6 : 2.3, height: i % 3 ? 1.6 : 2.3, borderRadius: 2, backgroundColor: '#F4F7FF' }, !still && loop({ opacity: 0.95 }, { opacity: 0.2 }, 2.4 + (i % 4) * 0.7, -d)]} />)}</Animated.View> : null}
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: cut + 30, overflow: 'hidden' }}>
          <Animated.View style={[{ position: 'absolute', width: field, height: field }, web && ({ mixBlendMode: 'screen' } as object), sun]}><Animated.View style={[StyleSheet.absoluteFill, paint(SUN), highSun]} /><Animated.View style={[StyleSheet.absoluteFill, paint(LOW), { transform: [{ scale: 1.3 }] }, low]} /></Animated.View>
          {night ? <Animated.View style={[{ position: 'absolute', width: field, height: field, alignItems: 'center', justifyContent: 'center' }, moon]}><Animated.View style={[StyleSheet.absoluteFill, paint(HALO), { opacity: 0.35 + 0.65 * full }, !still && loop({ transform: [{ scale: 0.97 }] }, { transform: [{ scale: 1.05 }] }, 7)]} /><View style={{ width: orb, height: orb, overflow: 'hidden' }}><Image source={MOON} fadeDuration={0} style={{ position: 'absolute', left: -(Math.max(1, Math.min(30, hijriDay)) - 1) * orb, top: 0, width: orb * 30, height: orb }} /></View></Animated.View> : null}
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: cut, bottom: 0, overflow: 'hidden' }}><View style={{ position: 'absolute', left: 0, right: 0, top: -cut, height: h }}>{frames('b')}</View><View style={[StyleSheet.absoluteFill, paint('linear-gradient(to bottom, rgba(8,10,16,0) 0%, rgba(8,10,16,0.38) 38%, rgba(8,10,16,0.62) 100%)'), fill && { opacity: 0 }]} /></View></>}
      </View> : null}
      {children}
    </View>
  );
});
/** One light of the day. It lies over the one before and grows as its time comes. */
function Frame({ m, from, to, src, box }: { m: SharedValue<number>; from: number; to: number; src: ImageSourcePropType; box: ViewStyle }) { const a = useAnimatedStyle(() => ({ opacity: clamp((m.value - from) / (to - from)) }), [from, to]); return <Animated.View style={[{ position: 'absolute' }, box, a]}><Image source={src} fadeDuration={0} resizeMode="cover" style={{ width: '100%', height: '100%' }} /></Animated.View>; }
