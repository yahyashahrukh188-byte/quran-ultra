import { Canvas, Fill, ImageShader, Shader, useImage } from '@shopify/react-native-skia';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { splashEffect } from './shaders';

const MASK_W = 1200, MASK_H = 1200;
/** Darkness, then gold dust gathers into the name, rests, and drifts away to reveal the app. A tap skips it. */
export function Splash({ onReady, onDone }: { onReady: () => void; onDone: () => void }) {
  const { width, height } = useWindowDimensions(); const reduced = useReducedMotion();
  const mask = useImage(require('../../assets/splash-mask.png'));
  const t = useSharedValue(0); const form = useSharedValue(0); const away = useSharedValue(0); const veil = useSharedValue(1); const done = useRef(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  useFrameCallback((f) => { t.value += Math.min(0.05, (f.timeSincePreviousFrame ?? 16) / 1000); });
  useEffect(() => {
    if (!mask) return; onReady();
    if (reduced) { form.value = 1; t.value = 1.6; veil.value = withDelay(900, withTiming(0, { duration: 350 }, (ok) => { if (ok) scheduleOnRN(finish); })); return; }
    form.value = withTiming(1, { duration: 2100, easing: Easing.bezier(0.3, 0.05, 0.25, 1) });
    away.value = withDelay(2950, withTiming(1, { duration: 1500, easing: Easing.bezier(0.45, 0, 0.5, 1) }));
    veil.value = withDelay(3850, withTiming(0, { duration: 650, easing: Easing.inOut(Easing.quad) }, (ok) => { if (ok) scheduleOnRN(finish); }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mask, reduced]);
  useEffect(() => { const id = setTimeout(() => { if (!mask) { onReady(); finish(); } }, 2500); return () => clearTimeout(id); /* never hold the app back */ });
  const w = Math.min(width * 0.92, height * 0.62, 600); const h = (w * MASK_H) / MASK_W;
  const uniforms = useDerivedValue(() => ({ res: [width, height], px: 1, t: t.value, form: form.value, away: away.value, box: [(width - w) / 2, height * 0.47 - h / 2, w, h], maskSize: [MASK_W, MASK_H] }));
  const fade = useAnimatedStyle(() => ({ opacity: veil.value }));
  const skip = () => { cancelAnimation(veil); veil.value = withTiming(0, { duration: 260 }, (ok) => { if (ok) scheduleOnRN(finish); }); };
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', zIndex: 100 }, fade]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessibilityRole="button" accessibilityLabel="Quran Ultra. Tap to continue.">
        {mask ? <Canvas style={StyleSheet.absoluteFill} pointerEvents="none"><Fill><Shader source={splashEffect()} uniforms={uniforms}><ImageShader image={mask} fit="none" x={0} y={0} width={MASK_W} height={MASK_H} /></Shader></Fill></Canvas> : null}
      </Pressable>
    </Animated.View>
  );
}
