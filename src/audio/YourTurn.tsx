import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../design/theme';
import { Icon } from '../ui/Icon';
import { Glass, T, Tap } from '../ui/kit';
import { skipTurn, usePlayer } from './player';
/** Shown while the reciter waits. The line empties as the time runs out; a touch moves on at once. */
export function YourTurn({ bare }: { bare?: boolean }) {
  const th = useTheme(); const turn = usePlayer((s) => s.turn); const k = useSharedValue(1);
  useEffect(() => { if (!turn) return; const left = Math.max(0, turn.until - Date.now()); k.value = left / turn.ms; k.value = withTiming(0, { duration: left, easing: Easing.linear }); }, [turn, k]);
  const bar = useAnimatedStyle(() => ({ width: `${k.value * 100}%` })); if (!turn) return null;
  const inside = <><Tap onPress={skipTurn} accessibilityLabel="Your turn to recite. Touch to go on" style={{ paddingHorizontal: 20, height: bare ? 62 : 52, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="mic" size={18} color={th.gold} /><T v="strong">Your turn</T><T v="meta" tone="soft">touch to go on</T></Tap><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2.5 }}><Animated.View style={[{ height: 2.5, backgroundColor: th.gold }, bar]} /></View></>;
  return bare ? <View style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'center' }}>{inside}</View> : <Glass radius={14}>{inside}</Glass>;
}
