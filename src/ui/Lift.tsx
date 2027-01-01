import { type ReactNode, useEffect } from 'react';
import { Platform, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { GLIDE } from './kit';

/** The chosen tab's drawing rises a little, and springs as it does. */
export function Lift({ on, children }: { on: boolean; children: ReactNode }) {
  const k = useSharedValue(on ? 1 : 0); useEffect(() => { if (Platform.OS !== 'web') k.value = withSpring(on ? 1 : 0, { damping: 11, stiffness: 260, mass: 0.7 }); }, [on, k]);
  const s = useAnimatedStyle(() => ({ transform: [{ translateY: -1.5 * k.value }, { scale: 1 + 0.12 * k.value }] })); if (Platform.OS === 'web') return <View style={[{ transform: [{ translateY: on ? -1.5 : 0 }, { scale: on ? 1.12 : 1 }] }, GLIDE]}>{children}</View>;
  return <Animated.View style={s}>{children}</Animated.View>;
}
