import { Image, Platform, ScrollView, View } from 'react-native';
import { PICTURES } from '../design/pictures';
import { SCENES } from '../design/sceneList';
import { useTheme } from '../design/theme';
import { useSettings } from '../state/settings';
import { T, Tap, tick } from './kit';
const W = 84, H = 132; const SHADES = 'linear-gradient(to bottom, #3E78B4, #8FBBDD 55%, #F3DDB0 72%, #C9A878)'; const DAY = (Platform.OS === 'web' ? { backgroundImage: SHADES } : { experimental_backgroundImage: SHADES }) as object;
/** A small picture of every background. */
export function ScenePicker() {
  const th = useTheme(); const now = useSettings((s) => s.scene); const set = useSettings((s) => s.set); const k = th.dark ? 0 : 1;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -24 }} contentContainerStyle={{ paddingHorizontal: 24, gap: 12 }}>{SCENES.map((s) => { const on = s.id === now; const show = s.n ? [s.n] : [];
    return <Tap key={s.id} onPress={() => { tick(); set({ scene: s.id }); }} accessibilityLabel={`${s.name} background`} accessibilityState={{ selected: on }} style={{ width: W, gap: 7 }}><View style={{ height: H, flexDirection: 'row', borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: th.bg, ...(s.id === 'auto' ? DAY : {}), borderWidth: on ? 2 : 1, borderColor: on ? th.green : th.glassEdge }}>{show.map((n) => <View key={n} style={{ flex: 1, overflow: 'hidden' }}><Image source={PICTURES[n][k]} resizeMode="cover" style={{ width: '100%', height: '100%' }} /></View>)}</View><T v="meta" center tone={on ? 'ink' : 'soft'} numberOfLines={1}>{s.name}</T></Tap>; })}</ScrollView>;
}
