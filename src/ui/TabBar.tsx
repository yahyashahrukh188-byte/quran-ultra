import { useEffect, type ComponentProps } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import type { Tabs } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spring, useTheme } from '../design/theme';
import { Icon, type IconName } from './Icon';
import { Glass, T, tick } from './kit';
import { MiniPlayer } from './MiniPlayer';
import { Burst } from '../design/Atmosphere';

type P = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
const ICONS: Record<string, IconName> = { index: 'today', quran: 'book', listen: 'listen', hifz: 'hifz', study: 'study' };
export function TabBar({ state, descriptors, emitter, navigateToTab }: P) {
  const th = useTheme(); const ins = useSafeAreaInsets(); const { width } = useWindowDimensions();
  const w = Math.min(width - 28, 460); const cell = w / state.routes.length;
  const x = useSharedValue(state.index * cell); const puff = useSharedValue(0);
  useEffect(() => { x.value = withSpring(state.index * cell, spring.soft); puff.value = 0; puff.value = withTiming(1, { duration: 900 }); }, [state.index, cell, x, puff]);
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(ins.bottom, 12), alignItems: 'center', gap: 8 }}>
      <MiniPlayer width={w} />
      <Glass radius={24} style={{ width: w, height: 62 }}>
        <Animated.View style={[{ position: 'absolute', top: 0, width: cell, alignItems: 'center', height: 62 }, bar]}><View style={{ width: 22, height: 2, backgroundColor: th.gold }} /><View style={{ position: 'absolute', top: 22 }}><Burst k={puff} size={70} /></View></Animated.View>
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
