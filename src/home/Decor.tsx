import { useEffect } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import type { Decor as Kind, Move } from '../design/look';
import { useTheme } from '../design/theme';

/** Slow movement for a drawing. Still when the phone asks for less motion. */
export function Moving({ move, children, slow = 1 }: { move: Move; children: React.ReactNode; slow?: number }) {
  const k = useSharedValue(0); const still = useReducedMotion() || move === 'none' || move === 'fade' || move === 'rise';
  useEffect(() => { if (still) { k.value = 0; return; } k.value = move === 'turn' ? withRepeat(withTiming(1, { duration: 48000 * slow, easing: Easing.linear }), -1) : withRepeat(withTiming(1, { duration: 3200 * slow, easing: Easing.inOut(Easing.sin) }), -1, true); }, [still, move, slow, k]);
  const st = useAnimatedStyle(() => (still ? {} : move === 'turn' ? { transform: [{ rotate: `${k.value * 360}deg` }] } : move === 'sway' ? { transformOrigin: 'top', transform: [{ rotate: `${(k.value - 0.5) * 5}deg` }] } : move === 'float' ? { transform: [{ translateY: (k.value - 0.5) * 10 }] } : { opacity: 0.55 + 0.45 * k.value }));
  return <Animated.View style={st}>{children}</Animated.View>;
}
function Lantern({ x, drop, size, slow }: { x: number; drop: number; size: number; slow: number }) {
  const th = useTheme(); const w = size, h = size * 1.75;
  return <View style={{ position: 'absolute', left: x - w / 2, top: 0 }}><Moving move="sway" slow={slow}><View style={{ alignItems: 'center', width: w }}><View style={{ width: 1, height: drop, backgroundColor: th.gold, opacity: 0.55 }} />
    <Svg width={w} height={h} viewBox="0 0 40 70"><Path d="M20 0a4 4 0 1 1 0 8a4 4 0 1 1 0-8Z" fill="none" stroke={th.gold} strokeWidth={1.3} /><Path d="M20 8C13 11 9 15 9 20H31C31 15 27 11 20 8Z" fill={th.gold} /><Path d="M8 22H32L29 52H11Z" fill={th.gold} fillOpacity={0.16} stroke={th.gold} strokeWidth={1.3} /><Path d="M15 22 14 52M25 22 26 52M20 27l5 9-5 9-5-9Z" fill="none" stroke={th.gold} strokeWidth={0.9} strokeOpacity={0.75} /><Circle cx={20} cy={37} r={4} fill={th.goldBright} fillOpacity={0.9} /><Path d="M10 54H30L27 59H13ZM20 59V68" fill={th.gold} stroke={th.gold} strokeWidth={1.2} /></Svg></View></Moving></View>;
}
const spark = (x: number, y: number, r: number) => `M${x} ${y - r}L${x + r * 0.22} ${y - r * 0.22}L${x + r} ${y}L${x + r * 0.22} ${y + r * 0.22}L${x} ${y + r}L${x - r * 0.22} ${y + r * 0.22}L${x - r} ${y}L${x - r * 0.22} ${y - r * 0.22}Z`;
const SKY = [[14, 30, 2.2], [27, 12, 1.4], [41, 34, 1.7], [55, 9, 2], [66, 27, 1.3], [78, 14, 1.8], [90, 33, 2.3], [35, 52, 1.2], [84, 54, 1.4]];
/** Decoration hung behind the top of Home. It never sits over anything that can be read or touched. */
export function Decor({ kind, top }: { kind: Kind; top: number }) {
  const th = useTheme(); const { width } = useWindowDimensions(); if (kind === 'none') return null; const w = Math.min(width, 900); const x0 = (width - w) / 2;
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 300, overflow: 'hidden' }}>
    {kind === 'lanterns' ? <><Lantern x={x0 + w * 0.895} drop={top + 62} size={40} slow={1.25} /><Lantern x={x0 + w * 0.765} drop={top + 44} size={28} slow={0.95} /><Lantern x={x0 + w * 0.67} drop={top + 50} size={20} slow={1.1} /></> : null}
    {kind === 'crescent' || kind === 'stars' ? <View style={{ position: 'absolute', left: x0, top: top + 34 }}><Moving move="glow"><Svg width={w} height={w * 0.62} viewBox="0 0 100 62">{SKY.map(([x, y, r], i) => <Path key={i} d={spark(x, y, r)} fill={th.gold} fillOpacity={0.5} />)}</Svg></Moving></View> : null}
    {kind === 'crescent' ? <View style={{ position: 'absolute', left: x0 + w - 132, top: top + 58 }}><Svg width={100} height={100} viewBox="0 0 100 100"><Path d="M66 12A40 40 0 1 0 88 66A33 33 0 1 1 66 12Z" fill={th.gold} /></Svg></View> : null}
    {kind === 'arches' ? <Svg width={w} height={230} viewBox="0 0 400 230" style={{ position: 'absolute', left: x0 }} preserveAspectRatio="none">{[0, 1, 2, 3].map((i) => <Path key={i} d={`M${i * 100} 0V96C${i * 100 + 8} 52 ${i * 100 + 34} 40 ${i * 100 + 50} 18C${i * 100 + 66} 40 ${i * 100 + 92} 52 ${i * 100 + 100} 96V0Z`} fill={th.raised} stroke={th.gold} strokeOpacity={0.35} strokeWidth={1} />)}</Svg> : null}
  </View>;
}
