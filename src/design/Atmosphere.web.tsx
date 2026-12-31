import { memo } from 'react';
import { Image, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSettings } from '../state/settings';
import { PICTURES } from './pictures';
import { inStudio } from './live';
import { chosenScene, sceneNumber, type Scene } from './sceneList';
import { LiveSky } from '../worship/LiveSky';
import { useTheme } from './theme';
const blend = (g: string) => (Platform.OS === 'web' ? { backgroundImage: g } : { experimental_backgroundImage: g }) as object;

interface Props { height?: number; light?: [number, number]; reach?: number; pattern?: number; density?: number; still?: boolean; scene?: Exclude<Scene, 'auto'>; veil?: number; /** Shows the sky itself, to be looked at. */ clear?: boolean; /** Quieter, behind the Quran text. */ deep?: boolean }
/** In a browser every background is a finished picture. Nothing is drawn while you scroll, so the page stays smooth and the phone stays cool. */
export const Atmosphere = memo(function Atmosphere({ light = [0.72, 0.12], scene = 'light', veil = 0, clear, deep }: Props) {
  const th = useTheme(); const pick = chosenScene(useSettings((s) => s.scene), th.scene, inStudio); const n = sceneNumber(pick, scene); const { width, height } = useWindowDimensions(); const p = PICTURES[n];
  if (pick === 'auto') return <LiveSky clear={clear} deep={deep} />; if (pick === 'plain') return deep ? null : <View pointerEvents="none" aria-hidden style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: 420, opacity: th.dark ? 1 : 0.35 }, blend(`linear-gradient(to bottom, ${th.dark ? 'rgba(72,190,148,0.42)' : 'rgba(72,190,148,0.5)'}, rgba(72,190,148,0))`)]} />;
  if (p) return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} aria-hidden><Image source={p[(th.dark ? 0 : 1) + (width > height ? 2 : width >= 700 ? 4 : 0)]} resizeMode="cover" fadeDuration={0} style={{ width: '100%', height: '100%', opacity: 1 - veil }} /></View>;
  const glow = (c: [number, number, number], x: number, y: number, r: number) => `radial-gradient(${r}% ${r * 0.62}% at ${x * 100}% ${y * 100}%, rgb(${c.map((v) => Math.round(v * 255)).join(',')}), transparent)`;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundImage: `${glow(th.warm, light[0], light[1], 90)}, ${glow(th.greenGlow, 1 - light[0], 0.72, 95)}` } as object]} />;
});
/** A ring of light that opens and fades when something is kept. Drive `k` from 0 to 1. */
export function Burst({ k, size = 84 }: { k: { value: number }; size?: number }) {
  const th = useTheme(); const a = useAnimatedStyle(() => ({ opacity: k.value > 0 && k.value < 1 ? 0.8 * (1 - k.value) : 0, transform: [{ scale: 0.35 + 0.75 * (1 - (1 - k.value) ** 3) }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, left: '50%', top: '50%', marginLeft: -size / 2, marginTop: -size / 2, borderRadius: size, borderWidth: 1.5, borderColor: th.goldBright, boxShadow: `0px 0px 14px ${th.gold}` }, a]} />;
}
