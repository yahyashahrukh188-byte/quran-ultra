import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { F, W, useTheme } from './theme';

/** Two panes of green glass turn into a star, the name appears, and the app is there. A tap skips it. */
export function Splash({ onReady, onDone }: { onReady: () => void; onDone: () => void }) {
  const th = useTheme(); const reduced = useReducedMotion(); const k = useSharedValue(reduced ? 1 : 0); const veil = useSharedValue(1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { onReady(); if (!reduced) k.value = withTiming(1, { duration: 900, easing: Easing.bezier(0.22, 0.9, 0.24, 1) }); veil.value = withDelay(1150, withTiming(0, { duration: 380 }, (ok) => { if (ok) scheduleOnRN(onDone); })); }, []);
  const fade = useAnimatedStyle(() => ({ opacity: veil.value, transform: [{ scale: 1 + (1 - veil.value) * 0.04 }] })); const mark = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ scale: 0.82 + 0.18 * k.value }, { rotate: `${(1 - k.value) * -22}deg` }] })); const name = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ translateY: (1 - k.value) * 8 }] }));
  const skip = () => { cancelAnimation(veil); veil.value = withTiming(0, { duration: 200 }, (ok) => { if (ok) scheduleOnRN(onDone); }); };
  return <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: th.bg, zIndex: 100 }, fade]}><Pressable style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 }} onPress={skip} accessibilityRole="button" accessibilityLabel="Quran Ultra. Tap to continue.">
    <Animated.View style={mark}><Svg width={92} height={92} viewBox="-50 -50 100 100"><Defs><LinearGradient id="open" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#3CCB9E" /><Stop offset="1" stopColor="#0B7557" /></LinearGradient></Defs><G fill="url(#open)" opacity={0.9}><Rect x={-29} y={-29} width={58} height={58} rx={9} opacity={0.6} /><Rect x={-29} y={-29} width={58} height={58} rx={9} opacity={0.6} rotation={45} /></G><Circle r={11} fill="#FFFFFF" /></Svg></Animated.View>
    <Animated.View style={name}><Text style={{ fontFamily: F.display, fontWeight: W.semi, fontSize: 21, letterSpacing: -0.4, color: th.ink }}>Quran Ultra</Text></Animated.View></Pressable></Animated.View>;
}
