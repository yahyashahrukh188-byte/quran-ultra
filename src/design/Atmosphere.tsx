import { Canvas, Fill, Shader } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { memo, useEffect, useMemo } from 'react';
import { Image, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { PICTURES } from './pictures';
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSettings } from '../state/settings';
import { canDraw } from './canDraw';
import { Safely } from './Safely';
import { ambientEffect, burstEffect } from './shaders';
import { sceneEffect, sceneNumber, type Scene } from './scenes';
import { chosenScene } from './sceneList';
import { LiveSky } from '../worship/LiveSky';
import { useTheme } from './theme';
const blend = (g: string) => (Platform.OS === 'web' ? { backgroundImage: g } : { experimental_backgroundImage: g }) as object;

interface Props { height?: number; light?: [number, number]; reach?: number; pattern?: number; density?: number; still?: boolean; /** What `A mix` shows here. */ scene?: Exclude<Scene, 'auto'>; /** 0 to 1: how far the picture fades into the page colour. */ veil?: number; /** Shows the sky itself, to be looked at. */ clear?: boolean; /** Quieter, behind the Quran text. */ deep?: boolean }
const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
/** The app's ground: soft light on a tessellation, with gold dust in the air. Stops moving when unseen or when motion is reduced. */
export const Atmosphere = memo(function Atmosphere({ height, light = [0.72, 0.12], reach = 0.75, pattern = 1, density = 0.6, still, scene = 'light', veil = 0, clear, deep }: Props) {
  const th = useTheme(); const base = useMemo(() => rgb(th.bg), [th.bg]); const win = useWindowDimensions(); const reduced = useReducedMotion(); const focused = useIsFocused();
  const level = useSettings((s) => s.dust); const amount = level === 'off' ? 0 : level === 'quiet' ? density * 0.45 : density;
  const pick = chosenScene(useSettings((s) => s.scene), th.scene); const n = sceneNumber(pick, scene); const h = n ? win.height : height ?? win.height; const w = win.width;
  const time = useSharedValue(40); const last = useSharedValue(0);
  const moving = focused && !reduced && !still && (amount > 0 || (n > 0 && level !== 'off'));
  const loop = useFrameCallback((f) => { if (f.timestamp - last.value > 30) { time.value += Math.min(0.1, (f.timestamp - last.value) / 1000); last.value = f.timestamp; } }, false);
  useEffect(() => { loop.setActive(moving); return () => loop.setActive(false); }, [moving, loop]);
  const uniforms = useDerivedValue(() => ({ res: [w, h], px: 1, t: time.value, density: amount, pattern, dark: th.dark ? 1 : 0, light, reach, melt: height ? 1 : 0, base, warm: th.warm, cool: th.greenGlow, dust: th.dust }));
  const picture = useDerivedValue(() => ({ res: [w, h], px: 1, t: time.value, density: amount, dark: th.dark ? 1 : 0, scene: n, veil, base, warm: th.warm, cool: th.greenGlow, dust: th.dust }));
  // Browsers allow only a few drawings at once, so a page that is out of sight gives its own back.
  const glow = (c: [number, number, number], x: number, y: number, r: number) => `radial-gradient(${r}% ${r * 0.62}% at ${x * 100}% ${y * 100}%, rgb(${c.map((v) => Math.round(v * 255)).join(',')}), transparent)`;
  if (Platform.OS === 'web' && (!canDraw() || !focused)) return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height: h, backgroundImage: `${glow(th.warm, light[0], light[1], 90)}, ${glow(th.greenGlow, 1 - light[0], 0.72, 95)}` } as object]} />;
  if (pick === 'auto') return <LiveSky clear={clear} deep={deep} />; if (pick === 'plain') return deep ? null : <View pointerEvents="none" aria-hidden style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: 420, opacity: th.dark ? 1 : 0.35 }, blend(`linear-gradient(to bottom, ${th.dark ? 'rgba(72,190,148,0.42)' : 'rgba(72,190,148,0.5)'}, rgba(72,190,148,0))`)]} />;
  // The night and the desert are finished pictures, the same ones a browser shows.
  if (n === 1 || n === 2) return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}><Image source={PICTURES[n][(th.dark ? 0 : 1) + (win.width > win.height ? 2 : win.width >= 700 ? 4 : 0)]} resizeMode="cover" fadeDuration={0} style={{ width: '100%', height: '100%', opacity: 1 - veil }} /></View>;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height: h }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Safely><Canvas style={{ width: w, height: h }}><Fill>{n ? <Shader source={sceneEffect()} uniforms={picture} /> : <Shader source={ambientEffect()} uniforms={uniforms} />}</Fill></Canvas></Safely>
    </View>
  );
});

/** Gold that breaks from a mark when it is made. Drive `k` from 0 to 1. */
export function Burst({ k, size = 84 }: { k: { value: number }; size?: number }) {
  const th = useTheme(); const off = useSettings((s) => s.dust) === 'off';
  const uniforms = useDerivedValue(() => ({ res: [size, size], px: 1, k: k.value, dust: th.dust }));
  if (off || !canDraw()) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, left: '50%', top: '50%', marginLeft: -size / 2, marginTop: -size / 2 }}><Safely><Canvas style={{ width: size, height: size }}><Fill><Shader source={burstEffect()} uniforms={uniforms} /></Fill></Canvas></Safely></View>;
}
