import { useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
/** The edge of the screen glows for a moment: red at a mistake. Seen from the corner of the eye, and on phones that cannot vibrate it is the clearest sign. */
export function Flash({ on, color = '226,60,48' }: { /** Flashes each time this changes to something. */ on: string | number | null | undefined; color?: string }) {
  const v = useSharedValue(0); const still = useReducedMotion(); useEffect(() => { if (on) v.value = still ? withSequence(withTiming(0.6, { duration: 200 }), withTiming(0, { duration: 900 })) : withSequence(withTiming(1, { duration: 70 }), withTiming(0.35, { duration: 130 }), withTiming(1, { duration: 80 }), withTiming(0, { duration: 700 })); }, [on, still, v]);
  const st = useAnimatedStyle(() => ({ opacity: v.value })); return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 50, borderWidth: 3, borderColor: `rgba(${color},0.9)`, ...(Platform.OS === 'web' ? ({ boxShadow: `inset 0 0 70px 6px rgba(${color},0.55)` } as object) : {}) }, st]} />;
}
