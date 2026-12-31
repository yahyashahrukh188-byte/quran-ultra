import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { tick } from '../ui/kit';

/** When a sideways drag last ended. A press that belongs to the same movement should do nothing. */
let dragged = 0; export const justSwiped = () => Date.now() - dragged < 250;
interface Props { index: number; count: number; width: number; onIndex: (i: number) => void; onDrag?: () => void; near?: number; /** `live` is true once the page has come to rest. */ render: (i: number, live: boolean) => ReactNode }
/**
 * Turns pages the way an Arabic book does: the next one waits on the left. It follows the finger, and a light flick
 * or a drag of a few millimetres is enough to turn it.
 */
export function Pager({ index, count, width, onIndex, onDrag, near = 2, render }: Props) {
  const reduced = useReducedMotion(); const x = useSharedValue(index * width); const from = useSharedValue(0); const [live, setLive] = useState(index); const aim = useRef(index); const now = useRef({ index, count, width }); now.current = { index, count, width };
  useEffect(() => { if (aim.current !== index || Math.round(x.value / width) !== index) { aim.current = index; cancelAnimation(x); x.value = index * width; setLive(index); } }, [index, width]);  // eslint-disable-line react-hooks/exhaustive-deps
  // The page comes to rest first. Only then is anything loaded or redrawn, so the slide itself stays smooth.
  const rest = useCallback((i: number) => { if (aim.current !== i) return; setLive(i); if (i !== now.current.index) onIndex(i); }, [onIndex]);
  const turn = useCallback((i: number, speed = 0) => {
    dragged = Date.now(); const { width: w } = now.current; if (i !== aim.current) tick(); aim.current = i;
    const end = (ok?: boolean) => { 'worklet'; if (ok) scheduleOnRN(rest, i); };
    x.value = reduced ? withTiming(i * w, { duration: 0 }, end) : withSpring(i * w, { damping: 30, stiffness: 190, mass: 0.9, velocity: speed, overshootClamping: true }, end);
  }, [onIndex, reduced, rest, x]);
  const release = useCallback((dx: number, v: number) => {
    const { count: n, width: w } = now.current; const i = aim.current; const far = Math.abs(dx) > Math.min(52, w * 0.13); const flick = Math.abs(v) > 200 && Math.abs(dx) > 8; const back = v * dx < 0 && Math.abs(v) > 260;
    turn(!back && (far || flick) ? Math.max(0, Math.min(n - 1, i + (dx > 0 ? 1 : -1))) : i, v);
  }, [turn]);
  const began = useCallback(() => { dragged = Date.now() + 5000; onDrag?.(); }, [onDrag]);
  const pan = Gesture.Pan().activeOffsetX([-9, 9]).failOffsetY([-16, 16]).maxPointers(1)
    .onStart(() => { cancelAnimation(x); from.value = x.value; scheduleOnRN(began); })
    .onUpdate((e) => { const to = from.value + e.translationX; const last = (count - 1) * width; x.value = to < 0 ? to * 0.3 : to > last ? last + (to - last) * 0.3 : to; })
    .onEnd((e) => { scheduleOnRN(release, e.translationX, e.velocityX); });
  useEffect(() => {
    if (Platform.OS !== 'web') return; let sum = 0; let quiet = 0;
    const step = (d: number) => { const s = now.current; onDrag?.(); turn(Math.max(0, Math.min(s.count - 1, aim.current + d))); };
    const key = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.matches?.('input,textarea')) return; if (e.key === 'ArrowLeft') step(1); else if (e.key === 'ArrowRight') step(-1); };
    const wheel = (e: WheelEvent) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Date.now() < quiet) return; sum += e.deltaX; if (Math.abs(sum) > 40) { step(sum < 0 ? 1 : -1); sum = 0; quiet = Date.now() + 650; } };
    window.addEventListener('keydown', key); window.addEventListener('wheel', wheel, { passive: true }); return () => { window.removeEventListener('keydown', key); window.removeEventListener('wheel', wheel); };
  }, [turn, onDrag]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const around = Array.from({ length: near * 2 + 1 }, (_, i) => index - near + i).filter((i) => i >= 0 && i < count); if (!around.includes(live) && live < count) around.push(live);
  return (
    <GestureDetector gesture={pan} touchAction="pan-y"><View style={[{ flex: 1, overflow: 'hidden' }, Platform.OS === 'web' && ({ userSelect: 'none', touchAction: 'pan-y' } as object)]}>
      <Animated.View style={[{ flex: 1 }, move]}>{around.map((i) => <View key={i} style={{ position: 'absolute', top: 0, bottom: 0, left: -i * width, width }} accessibilityElementsHidden={i !== index} importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'} aria-hidden={i !== index}>{render(i, i === live)}</View>)}</Animated.View>
    </View></GestureDetector>
  );
}
