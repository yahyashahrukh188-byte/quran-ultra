export { Oops as ErrorBoundary } from '../../src/ui/Oops';
import { Tabs } from 'expo-router';
import { TabBar } from '../../src/ui/TabBar';
export default function Layout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: 'transparent' } }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="quran" options={{ title: 'Quran' }} />
      <Tabs.Screen name="listen" options={{ title: 'Listen' }} />
      <Tabs.Screen name="hifz" options={{ title: 'Memorise' }} />
      <Tabs.Screen name="study" options={{ title: 'Ask' }} />
    </Tabs>
  );
}
