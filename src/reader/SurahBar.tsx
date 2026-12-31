import { memo, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SURAHS } from '../data/quran';
import { spring, useTheme } from '../design/theme';
import { tick } from '../ui/kit';

/** One surah from its first ayah to its last. Drag or touch anywhere along it to go to that ayah, in the text and in the recitation. */
export const SurahBar = memo(function SurahBar({ surah, ayah, through = 0, onHold, onSeek }: { surah: number; /** Ayah number within the surah. */ ayah: number; /** How far into that ayah, from 0 to 1. */ through?: number; /** The ayah under the finger, and null when it lifts. */ onHold: (n: number | null) => void; onSeek: (n: number) => void }) {
  const th = useTheme(); const n = SURAHS[surah - 1].count; const still = useReducedMotion(); const [w, setW] = useState(0); const [busy, setBusy] = useState(false);
  const k = useSharedValue(0); const held = useSharedValue(0); const last = useSharedValue(0); const want = Math.min(1, (ayah - 1 + through) / Math.max(1, n));
  useEffect(() => { if (!busy) k.value = still ? want : withTiming(want, { duration: 420, easing: Easing.out(Easing.cubic) }); }, [want, busy, still, k]);
  const show = (i: number) => { setBusy(true); onHold(i); tick(); }; const done = (i: number) => { setBusy(false); onHold(null); onSeek(i); };
  const pick = (x: number) => { 'worklet'; const f = Math.max(0, Math.min(1, x / Math.max(1, w))); k.value = f; const i = Math.min(n, Math.floor(f * n) + 1); if (i !== last.value) { last.value = i; scheduleOnRN(show, i); } return i; };
  const pan = Gesture.Pan().minDistance(0).shouldCancelWhenOutside(false).onBegin((e) => { last.value = 0; held.value = withSpring(1, spring.tap); pick(e.x); }).onUpdate((e) => { pick(e.x); }).onFinalize((e) => { held.value = withSpring(0, spring.tap); scheduleOnRN(done, pick(e.x)); });
  const fill = useAnimatedStyle(() => ({ width: k.value * w })); const knob = useAnimatedStyle(() => ({ transform: [{ translateX: k.value * w - 8 }, { scale: 1 + held.value * 0.45 }] })); const track = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + held.value * 0.6 }] }));
  return <GestureDetector gesture={pan} touchAction="none"><View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="adjustable" accessibilityLabel={`Place in ${SURAHS[surah - 1].name}`} accessibilityValue={{ min: 1, max: n, now: ayah, text: `Ayah ${ayah} of ${n}` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => onSeek(Math.max(1, Math.min(n, ayah + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))} style={{ height: 30, justifyContent: 'center' }}>
    <Animated.View style={[{ height: 5, borderRadius: 3, backgroundColor: th.line, overflow: 'hidden' }, track]}><Animated.View style={[{ height: 5, borderRadius: 3, backgroundColor: th.gold }, fill]} /></Animated.View>
    <Animated.View style={[{ position: 'absolute', left: 0, width: 16, height: 16, borderRadius: 8, backgroundColor: th.goldBright, boxShadow: '0px 1px 4px rgba(0,0,0,0.35)' }, knob]} /></View></GestureDetector>;
});
