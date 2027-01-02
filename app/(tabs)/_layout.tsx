export { Oops as ErrorBoundary } from '../../src/ui/Oops';
import { Tabs } from 'expo-router';
import { useIsFocused } from 'expo-router';
import { type ComponentRef, type ReactNode, useLayoutEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { settle } from '../../src/ui/go';
import { Dressed } from '../../src/design/LookContext';
import { TabBar } from '../../src/ui/TabBar';
/** In the browser each tab settles into place as it is opened. Phones have their own movement for this. */
function Scene({ children }: { children: ReactNode }) {
  const on = useIsFocused(); const ref = useRef<ComponentRef<typeof View>>(null); const first = useRef(true);
  useLayoutEffect(() => { settle(ref.current, on, first.current && !opened); first.current = false; opened = true; }, [on]); return <View ref={ref} style={{ flex: 1 }}>{children}</View>;
}
let opened = false;
export default function Layout() {
  return (
    <Tabs screenLayout={({ children }) => (Platform.OS === 'web' ? <Scene><Dressed>{children}</Dressed></Scene> : <Dressed>{children}</Dressed>)} tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'shift', sceneStyle: { backgroundColor: 'transparent' } }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="quran" options={{ title: 'Quran' }} />
      <Tabs.Screen name="listen" options={{ title: 'Listen' }} />
      <Tabs.Screen name="hifz" options={{ title: 'Memorise' }} />
      <Tabs.Screen name="study" options={{ title: 'Ask' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
