import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useHifz } from '../state/hifz';
import { today, useLibrary } from '../state/library';
import { useSettings } from '../state/settings';
import { useTheme } from '../design/theme';
import { isDue } from '../hifz/schedule';
import { star } from './kit';

const Arc = Animated.createAnimatedComponent(Circle);
export interface Goal { id: 'read' | 'listen' | 'memorise'; name: string; done: number; of: number; text: string }
/** Reading, listening and memorising today, against the reader's own aims. */
export function useToday(): Goal[] {
  const d = today(); const pages = useLibrary((s) => s.days[d]?.length ?? 0); const secs = useLibrary((s) => s.listened[d] ?? 0); const reviews = useHifz((s) => s.perDay[d] ?? 0); const due = useHifz((s) => s.portions.filter((p) => isDue(p, d)).length); const goalP = useSettings((s) => s.dailyPages); const goalM = useSettings((s) => s.dailyMinutes);
  const min = Math.floor(secs / 60); const all = Math.max(1, reviews + due);
  return [{ id: 'read', name: 'Read', done: pages, of: goalP, text: `${pages} of ${goalP} ${goalP === 1 ? 'page' : 'pages'}` }, { id: 'listen', name: 'Listen', done: secs / 60, of: goalM, text: `${min} of ${goalM} min` }, { id: 'memorise', name: 'Memorise', done: reviews, of: all, text: reviews || due ? `${reviews} of ${all}` : 'Nothing due' }];
}
export const ringColors = (dark: boolean) => (dark ? ['#E8D6AC', '#4FB58C', '#B98F45'] : ['#7F6226', '#1D6B4F', '#B8924A']);
/** Three circles that close through the day, around the app's own star. */
export function Rings({ goals, size = 132 }: { goals: Goal[]; size?: number }) {
  const th = useTheme(); const c = ringColors(th.dark); const w = size * 0.082; const full = goals.every((g) => g.done >= g.of);
  return <View accessible accessibilityRole="image" accessibilityLabel={goals.map((g) => `${g.name}, ${g.text}`).join('. ')}><Svg width={size} height={size}>
    {goals.map((g, i) => { const r = size / 2 - w / 2 - i * (w * 1.36); return <Ring key={g.id} r={r} c={size / 2} w={w} color={c[i]} value={Math.min(1, g.done / g.of)} delay={i * 110} />; })}
    <Path d={star(27)} transform={`translate(${size / 2} ${size / 2}) scale(${size * 0.0029})`} fill={full ? th.gold : 'none'} stroke={th.gold} strokeWidth={3.4} /></Svg></View>;
}
function Ring({ r, c, w, color, value, delay }: { r: number; c: number; w: number; color: string; value: number; delay: number }) {
  const still = useReducedMotion(); const k = useSharedValue(still ? value : 0); const len = 2 * Math.PI * r; useEffect(() => { k.value = still ? value : withDelay(delay, withTiming(value, { duration: 900, easing: Easing.out(Easing.cubic) })); }, [value, still, delay, k]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - k.value), strokeOpacity: k.value > 0.004 ? 1 : 0 }));
  return <><Circle cx={c} cy={c} r={r} fill="none" stroke={color} strokeOpacity={0.17} strokeWidth={w} /><Arc animatedProps={props} cx={c} cy={c} r={r} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={`${len} ${len}`} transform={`rotate(-90 ${c} ${c})`} /></>;
}
