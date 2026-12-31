import { Canvas, Group, Rect, Shader, rrect, rect } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { PICTURES } from '../design/Atmosphere';
import { canDraw } from '../design/canDraw';
import { Safely } from '../design/Safely';
import { SCENES, sceneEffect } from '../design/scenes';
import { ambientEffect } from '../design/shaders';
import { useTheme } from '../design/theme';
import { useSettings } from '../state/settings';
import { T, Tap, tick } from './kit';

const W = 84, H = 132, G = 12; const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** Small live pictures of every background, drawn together on one canvas. */
export function ScenePicker() {
  const th = useTheme(); const now = useSettings((s) => s.scene); const set = useSettings((s) => s.set); const full = SCENES.length * (W + G) - G;
  const u = useMemo(() => { const c = { base: rgb(th.bg), warm: th.warm, cool: th.greenGlow, dust: th.dust, dark: th.dark ? 1 : 0, res: [W, H], px: W / 390, t: 40, density: 0.3 }; return { scene: (n: number) => ({ ...c, scene: n, veil: 0 }), soft: { ...c, pattern: 1, light: [0.7, 0.1], reach: 0.7, melt: 0 } }; }, [th]);
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -22 }} contentContainerStyle={{ paddingHorizontal: 22 }}><View style={{ width: full }}>
    <View pointerEvents="none" style={{ position: 'absolute', width: full, height: H }}>{canDraw() ? <Safely><Canvas style={{ width: full, height: H }}>{SCENES.map((s, i) => { const x = i * (W + G); return <Group key={s.id} clip={rrect(rect(x, 0, W, H), 16, 16)}>
      {s.id === 'light' ? <Rect x={x} y={0} width={W} height={H}><Shader source={ambientEffect()} uniforms={u.soft} transform={[{ translateX: x }]} /></Rect>
        : s.id === 'auto' ? [1, 3, 2].map((n, k) => <Rect key={n} x={x + (k * W) / 3} y={0} width={W / 3 + 1} height={H}><Shader source={sceneEffect()} uniforms={u.scene(n)} transform={[{ translateX: x }]} /></Rect>)
          : <Rect x={x} y={0} width={W} height={H}><Shader source={sceneEffect()} uniforms={u.scene(s.n)} transform={[{ translateX: x }]} /></Rect>}</Group>; })}</Canvas></Safely> : null}</View>
    <View style={{ flexDirection: 'row', gap: G }}>{SCENES.map((s) => { const on = s.id === now; return <Tap key={s.id} onPress={() => { tick(); set({ scene: s.id }); }} accessibilityLabel={`${s.name} background`} accessibilityState={{ selected: on }} style={{ width: W, gap: 7 }}><View style={{ height: H, borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden', borderWidth: on ? 2 : 1, borderColor: on ? th.green : th.glassEdge }}>{!canDraw() && PICTURES[s.n || (s.id === 'auto' ? 1 : 0)] ? <Image source={PICTURES[s.n || 1][th.dark ? 0 : 1]} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : null}</View><T v="meta" center tone={on ? 'ink' : 'soft'} numberOfLines={1}>{s.name}</T></Tap>; })}</View>
  </View></ScrollView>;
}
