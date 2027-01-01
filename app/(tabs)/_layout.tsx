export { Oops as ErrorBoundary } from '../../src/ui/Oops';
import { Tabs } from 'expo-router';
import { useIsFocused } from 'expo-router';
import { type ComponentRef, type ReactNode, useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { settle } from '../../src/ui/go';
import { TabBar } from '../../src/ui/TabBar';
let last = 0; const ORDER = ['index', 'quran', 'listen', 'hifz', 'study'];
/** In the browser each tab settles into place as it is opened. Phones have their own movement for this. */
function Scene({ name, children }: { name: string; children: ReactNode }) {
  const on = useIsFocused(); const ref = useRef<ComponentRef<typeof View>>(null); const first = useRef(true);
  useEffect(() => { if (!on) return; const i = ORDER.indexOf(name); if (!first.current || i !== last) settle(ref.current, i - last); first.current = false; last = i; }, [on, name]); return <View ref={ref} style={{ flex: 1 }}>{children}</View>;
}
export default function Layout() {
  return (
    <Tabs screenLayout={Platform.OS === 'web' ? ({ route, children }) => <Scene name={route.name}>{children}</Scene> : undefined} tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'shift', sceneStyle: { backgroundColor: 'transparent' } }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="quran" options={{ title: 'Quran' }} />
      <Tabs.Screen name="listen" options={{ title: 'Listen' }} />
      <Tabs.Screen name="hifz" options={{ title: 'Memorise' }} />
      <Tabs.Screen name="study" options={{ title: 'Ask' }} />
    </Tabs>
  );
}
