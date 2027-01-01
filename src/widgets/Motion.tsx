import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import type { Anim } from '../design/look';
/** Phones play the entrance. The moving kinds are for the web, where they cost nothing. */
export function Motion({ a, style, children }: { a?: Anim; id: string; style?: ViewStyle; children: ReactNode }) { if (!a?.in) return <View style={style}>{children}</View>; const E = a.in === 'fade' || a.in === 'blur' ? FadeIn : a.in === 'scale' || a.in === 'spring' ? ZoomIn : FadeInDown; return <Animated.View entering={E.duration(a.dur ?? 600).delay(a.delay ?? 0)} style={style}>{children}</Animated.View>; }
