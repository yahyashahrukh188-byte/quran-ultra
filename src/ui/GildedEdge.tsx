import { memo, useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';
import { PAGE_COUNT } from '../data/quran';
import { spring, useTheme } from '../design/theme';
import { useState } from 'react';

/**
 * The fore-edge of the mushaf: one sliver for every page, first page on the right as in the printed book. Pages that
 * have been read are gilded. Drag along it to turn to a page.
 */
export const GildedEdge = memo(function GildedEdge({ read, page, onPage, height = 34, style }: { read: Record<number, unknown>; page?: number; onPage?: (p: number) => void; height?: number; style?: StyleProp<ViewStyle> }) {
  const th = useTheme(); const [w, setW] = useState(0); const x = useSharedValue(0); const held = useSharedValue(0);
  const { plain, gilt } = useMemo(() => {
    if (!w) return { plain: '', gilt: '' };
    const step = w / PAGE_COUNT; const group = Math.max(1, Math.ceil(2.1 / step)); let a = '', b = '';
    for (let p = 0; p < PAGE_COUNT; p += group) {
      let n = 0; for (let k = p; k < Math.min(PAGE_COUNT, p + group); k++) if (read[k + 1]) n++;
      const px = (w - (p + group / 2) * step).toFixed(1); const jig = 0.10 * Math.abs(Math.sin(p * 12.9898) * 43758.5453 % 1);
      if (n) b += `M${px} ${(height * 0.06).toFixed(1)}V${height}`; else a += `M${px} ${(height * (0.24 + jig)).toFixed(1)}V${height}`;
    }
    return { plain: a, gilt: b };
  }, [w, read, height]);
  const at = (px: number) => Math.min(PAGE_COUNT, Math.max(1, Math.ceil(((w - px) / w) * PAGE_COUNT)));
  const done = (px: number) => onPage?.(at(px));
  const pan = Gesture.Pan().enabled(!!onPage).activeOffsetX([-6, 6]).onBegin((e) => { x.value = e.x; held.value = withSpring(1, spring.tap); }).onUpdate((e) => { x.value = Math.min(w, Math.max(0, e.x)); }).onEnd((e) => { scheduleOnRN(done, e.x); }).onFinalize(() => { held.value = withSpring(0, spring.tap); });
  const tap = Gesture.Tap().enabled(!!onPage).onEnd((e) => { scheduleOnRN(done, e.x); });
  const hand = useAnimatedStyle(() => ({ opacity: held.value, transform: [{ translateX: x.value - 1 }] }));
  const here = page && w ? w - ((page - 0.5) / PAGE_COUNT) * w : 0;
  const body = (
    <View style={[{ height }, style]} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole={onPage ? 'adjustable' : 'image'} accessibilityLabel={`${Object.keys(read).length} of 604 pages read${page ? `, now on page ${page}` : ''}`}
      accessibilityActions={onPage ? [{ name: 'increment' }, { name: 'decrement' }] : undefined} onAccessibilityAction={(e) => page && onPage?.(Math.min(604, Math.max(1, page + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}>
      {w ? <Svg width={w} height={height}><Path d={plain} stroke={th.ink} strokeOpacity={th.dark ? 0.2 : 0.26} strokeWidth={0.8} /><Path d={gilt} stroke={th.gold} strokeWidth={1.3} /></Svg> : null}
      {page && w ? <View style={{ position: 'absolute', left: here - 1, top: -5, bottom: 0, width: 2, backgroundColor: th.goldBright }} /> : null}
      <Animated.View style={[{ position: 'absolute', left: 0, top: -9, bottom: -3, width: 2, backgroundColor: th.ink }, hand]} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: th.line }} />
    </View>);
  return onPage ? <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>{body}</GestureDetector> : body;
});
