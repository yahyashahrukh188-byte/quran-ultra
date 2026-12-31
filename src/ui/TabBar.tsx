import { useEffect, type ComponentProps } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import type { Tabs } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spring, useTheme } from '../design/theme';
import { Icon, type IconName } from './Icon';
import { Glass, T, rim, tick } from './kit';
import { MiniPlayer } from './MiniPlayer';
import { Burst } from '../design/Atmosphere';

type P = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
const ICONS: Record<string, IconName> = { index: 'today', quran: 'book', listen: 'listen', hifz: 'hifz', study: 'study' };
export function TabBar({ state, descriptors, emitter, navigateToTab }: P) {
  const th = useTheme(); const ins = useSafeAreaInsets(); const { width } = useWindowDimensions();
  const w = Math.min(width - 28, width >= 760 ? 640 : 460); const cell = w / state.routes.length;
  const x = useSharedValue(state.index * cell); const tail = useSharedValue(state.index * cell); const puff = useSharedValue(0);
  useEffect(() => { x.value = withSpring(state.index * cell, { damping: 19, stiffness: 260, mass: 0.8 }); tail.value = withSpring(state.index * cell, { damping: 21, stiffness: 130, mass: 0.9 }); puff.value = 0; puff.value = withTiming(1, { duration: 900 }); }, [state.index, cell, x, tail, puff]);
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  // The drop's two ends run at different speeds, so it stretches as it leaves and gathers as it lands.
  const drip = useAnimatedStyle(() => { const a = Math.min(x.value, tail.value); const far = Math.abs(x.value - tail.value); return { width: cell - 8 + far, transform: [{ translateX: a + 4 }, { scaleY: 1 - Math.min(0.22, far / (cell * 6)) }] }; });
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(ins.bottom, 12), alignItems: 'center', gap: 8 }}>
      <MiniPlayer width={w} />
      <Glass radius={32} style={{ width: w, height: 64 }}>
        <Animated.View style={[{ position: 'absolute', top: 5, height: 54, borderRadius: 27, backgroundColor: th.greenWash, boxShadow: rim(th.dark) }, drip]} />
        <Animated.View style={[{ position: 'absolute', top: 0, width: cell, alignItems: 'center', height: 62 }, bar]}><View style={{ position: 'absolute', top: 22 }}><Burst k={puff} size={70} /></View></Animated.View>
        <View style={{ flexDirection: 'row', flex: 1 }} accessibilityRole="tablist">
          {state.routes.map((r, i) => { const on = i === state.index; const title = descriptors[r.key].options.title ?? r.name; return (
            <Pressable key={r.key} accessibilityRole="tab" accessibilityLabel={title} accessibilityState={{ selected: on }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }}
              onPress={() => { const e = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true }); if (!on && !e.defaultPrevented) { tick(); navigateToTab(r.key); } }}>
              <Icon name={ICONS[r.name] ?? 'today'} size={22} color={on ? th.gold : th.soft} />
              <T v="meta" maxFontSizeMultiplier={1.15} style={{ fontSize: 11, lineHeight: 14 }} tone={on ? 'ink' : 'soft'}>{title}</T>
            </Pressable>); })}
        </View>
      </Glass>
    </View>
  );
}
