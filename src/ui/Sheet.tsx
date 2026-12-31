import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, useTheme } from '../design/theme';
import { IconButton, T, rim } from './kit';
import { Portal } from './Portal';

/** A panel that rises on a spring and follows the finger back down. */
export function Sheet({ open, onClose, title, children, tall, left }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; tall?: boolean; left?: ReactNode }) {
  const th = useTheme(); const { height, width } = useWindowDimensions(); const ins = useSafeAreaInsets(); const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(open); const y = useSharedValue(height); const start = useSharedValue(0);
  const gone = useCallback(() => setMounted(false), []);
  useEffect(() => {
    if (open) { setMounted(true); y.value = reduced ? 0 : withSpring(0, spring.sheet); }
    else y.value = withTiming(height, { duration: reduced ? 0 : 280, easing: Easing.bezier(0.4, 0, 0.7, 1) }, (ok) => { if (ok) scheduleOnRN(gone); });
  }, [open, height, reduced, y, gone]);
  useEffect(() => { if (!open || Platform.OS === 'web') return; const s = BackHandler.addEventListener('hardwareBackPress', () => { onClose(); return true; }); return () => s.remove(); }, [open, onClose]);
  const pan = Gesture.Pan().activeOffsetY(8).onStart(() => { start.value = y.value; }).onUpdate((e) => { y.value = Math.max(0, start.value + e.translationY); }).onEnd((e) => { if (y.value > 110 || e.velocityY > 900) scheduleOnRN(onClose); else y.value = withSpring(0, spring.sheet); });
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const shade = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, y.value / (height * 0.7)) }));
  if (!mounted) return null;
  return (
    <Portal><View style={[StyleSheet.absoluteFill, { zIndex: 40 }]} pointerEvents={open ? 'auto' : 'none'} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: th.dark ? 'rgba(0,0,0,0.45)' : 'rgba(18,40,33,0.22)' }, shade]}><Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" /></Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
        <Animated.View style={[{ maxHeight: height * (tall ? 0.92 : 0.84), height: tall ? height * 0.92 : undefined, width: Math.min(width - 16, 640), alignSelf: 'center', marginBottom: Math.max(8, ins.bottom * 0.5), borderRadius: 34, borderCurve: 'continuous', overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: th.glassEdge, backgroundColor: Platform.OS === 'web' ? (th.dark ? 'rgba(28,35,33,0.72)' : 'rgba(250,252,251,0.80)') : th.raised, boxShadow: rim(th.dark, true) }, Platform.OS === 'web' && ({ backdropFilter: 'blur(34px) saturate(1.9)', WebkitBackdropFilter: 'blur(34px) saturate(1.9)' } as object), panel]}>
          <GestureDetector gesture={pan}><View style={{ paddingTop: 9, paddingHorizontal: 20 }}><View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: th.faint, opacity: 0.6 }} />
            {title ? <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52 }}>{left}<T v="heading" style={{ flex: 1 }} accessibilityRole="header" numberOfLines={1}>{title}</T><IconButton name="close" label="Close" size={19} color={th.soft} onPress={onClose} style={{ marginRight: -12 }} /></View> : <View style={{ height: 14 }} />}</View></GestureDetector>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 26 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View></Portal>
  );
}
