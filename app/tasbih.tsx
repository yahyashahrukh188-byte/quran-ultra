import { useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';
import Svg, { Circle } from 'react-native-svg';
import { Atmosphere } from '../src/design/Atmosphere';
import { spring, useTheme } from '../src/design/theme';
import { DHIKR, useTasbih } from '../src/state/tasbih';
import { today } from '../src/state/library';
import { Choice, IconButton, Page, T, Tap, TextLink, thud, tick } from '../src/ui/kit';
import { Sheet } from '../src/ui/Sheet';

const Arc = Animated.createAnimatedComponent(Circle);
/** The whole middle of the screen counts, so it can be used without looking. */
export default function Tasbih() {
  const th = useTheme(); const { width, height } = useWindowDimensions(); const s = useTasbih(); const d = DHIKR.find((x) => x.id === s.which) ?? DHIKR[0]; const n = s.counts[d.id] ?? 0; const goal = s.goals[d.id] ?? d.goal; const [aim, setAim] = useState(false);
  const size = Math.min(width * 0.72, height * 0.4, 340); const r = 46; const len = 2 * Math.PI * r; const round = n % goal; const k = useSharedValue(0); const pop = useSharedValue(1); const full = n > 0 && round === 0;
  useEffect(() => { k.value = withTiming(full ? 1 : round / goal, { duration: 180 }); }, [round, goal, full, k]);
  const arc = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - k.value) })); const beat = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const count = () => { s.add(); if ((n + 1) % goal === 0) thud(); else tick(); pop.value = withSequence(withTiming(1.035, { duration: 60 }), withSpring(1, spring.tap)); };
  return (
    <View style={{ flex: 1 }}><Page back title="Tasbih" scroll={false} atmosphere={<Atmosphere scene="water" height={height} light={[0.5, 0.45]} reach={0.6} density={0.5} pattern={0.5} />} right={<TextLink title={`${goal} times`} onPress={() => setAim(true)} />}>
      <View style={{ height: 54 }}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, gap: 8, alignItems: 'center' }}>{DHIKR.map((x) => { const on = x.id === d.id; return <Tap key={x.id} onPress={() => { tick(); s.choose(x.id); }} accessibilityState={{ selected: on }} accessibilityLabel={x.say} style={{ minHeight: 42, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 21, borderWidth: 1, borderColor: on ? th.gold : th.line, backgroundColor: on ? th.wash : undefined }}><T v="label" tone={on ? 'gold' : 'soft'}>{x.say}</T></Tap>; })}</ScrollView></View>
      <Pressable onPress={count} accessibilityRole="button" accessibilityLabel={`Count ${d.say}. ${n} so far`} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 26, paddingHorizontal: 22 }}>
        <View style={{ alignItems: 'center' }}><T v="arabic" center style={{ fontSize: 38, lineHeight: 74 }}>{d.ar}</T><T tone="soft" center>{d.means}</T></View>
        <Animated.View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, beat]}><Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}><Circle cx={50} cy={50} r={r} stroke={th.line} strokeWidth={2.6} fill={th.wash} /><Arc cx={50} cy={50} r={r} stroke={th.gold} strokeWidth={2.6} strokeLinecap="round" strokeDasharray={len} fill="none" animatedProps={arc} /></Svg><T v="figure" allowFontScaling={false} style={{ fontSize: size * 0.27, lineHeight: size * 0.33 }}>{full ? goal : round}</T><T tone="soft">of {goal}</T></Animated.View>
        <T v="meta" tone="soft">{n >= goal ? `${Math.floor(n / goal)} ${Math.floor(n / goal) === 1 ? 'round' : 'rounds'} complete` : 'Touch anywhere to count'}</T>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingBottom: 34 }}><IconButton name="minus" label="Take one back" color={th.soft} onPress={s.back} disabled={!n} /><T v="meta" tone="soft">{s.days[today()] ?? 0} today</T><TextLink title="Start again" onPress={s.reset} /></View>
    </Page><Sheet open={aim} onClose={() => setAim(false)} title="How many times?"><Choice items={[33, 34, 99, 100, 500, 1000].map((x) => ({ key: x, label: String(x) }))} value={goal} onChange={(x) => { s.setGoal(x); setAim(false); }} /></Sheet></View>
  );
}
