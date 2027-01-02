import type { ComponentProps } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import type { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../design/theme';
import { Icon, type IconName } from './Icon';
import { Glass, T, rim, tick } from './kit';
import { useShown } from '../design/LookContext';
import { El, surface } from '../widgets/Box';
import { useRouter } from './go';
import { MiniPlayer } from './MiniPlayer';

type P = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
/** Three places: Home, the Quran, and Settings. Listening, reciting and memorising are inside the reader. */
export function TabBar({ state, navigateToTab }: P) {
  const skin = useShown().pieces?.nav; const th = useTheme(); const ins = useSafeAreaInsets(); const { width } = useWindowDimensions(); const router = useRouter(); const now = state.routes[state.index].name; const on = now === 'index'; const set = now === 'settings'; const to = (name: string) => () => { if (now !== name) { tick(); const key = state.routes.find((r) => r.name === name)!.key; requestAnimationFrame(() => navigateToTab(key)); } };
  const w = Math.min(width - 28, 380); const cell = w / 3; const items: { title: string; icon: IconName; lit: boolean; go: () => void }[] = [{ title: 'Home', icon: 'today', lit: on, go: to('index') }, { title: 'Quran', icon: 'book', lit: false, go: () => { tick(); router.push('/read'); } }, { title: 'Settings', icon: 'settings', lit: set, go: to('settings') }];
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(ins.bottom, 12), alignItems: 'center', gap: 8 }}>
      <MiniPlayer width={Math.min(width - 28, 460)} />
      <El id="nav"><Glass radius={typeof skin?.r === 'number' && skin.r >= 0 ? skin.r : 32} style={{ width: w, height: 64, ...(skin ? surface({ ...skin, r: undefined, glow: undefined } as never, th) : {}) }}>
        {on || set ? <View style={{ position: 'absolute', top: 5, left: on ? 4 : cell * 2 + 4, height: 54, borderRadius: 27, backgroundColor: th.greenWash, boxShadow: rim(th), width: cell - 8 }} /> : null}
        <View style={{ flexDirection: 'row', flex: 1 }} accessibilityRole="tablist">
          {items.map((x) => <Pressable key={x.title} accessibilityRole="tab" accessibilityLabel={x.title} accessibilityState={{ selected: x.lit }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }} onPress={x.go}>
            <Icon name={x.icon} size={23} color={x.lit ? th.gold : th.soft} /><T v="meta" maxFontSizeMultiplier={1.15} style={{ fontSize: 12, lineHeight: 15 }} tone={x.lit ? 'ink' : 'soft'}>{x.title}</T>
          </Pressable>)}
        </View>
      </Glass></El>
    </View>
  );
}
