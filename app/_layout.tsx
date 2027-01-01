export { Oops as ErrorBoundary } from '../src/ui/Oops';
import { useRefreshPremium } from '../src/account/premium';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import { Dressed, LookContext } from '../src/design/LookContext';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { canDraw } from '../src/design/canDraw';
import { Safely } from '../src/design/Safely';
import { Splash } from '../src/design/Splash';
import { THEMES, ThemeContext } from '../src/design/theme';
import { loadCatalogue } from '../src/audio/catalogue';
import { PortalHost } from '../src/ui/Portal';
import { startTouch } from '../src/ui/go';
import { FlightLayer } from '../src/ui/Flight';
import { useSettings } from '../src/state/settings';
import { useNature } from '../src/audio/nature';
import { dress, startLook, useLook, useStudioMode, useWhere } from '../src/design/live';
import { startAccount } from '../src/account/session';
import { refreshAlerts } from '../src/worship/alerts';

SplashScreen.preventAutoHideAsync().catch(() => {}); startTouch();
let opened = false;
export default function Root() {
  const [ok, failed] = useFonts({
    UthmanicHafs: require('../assets/fonts/UthmanicHafs.ttf'),
    Marcellus: require('@expo-google-fonts/marcellus/400Regular/Marcellus_400Regular.ttf'),
    Hanken: require('@expo-google-fonts/hanken-grotesk/400Regular/HankenGrotesk_400Regular.ttf'),
    HankenMedium: require('@expo-google-fonts/hanken-grotesk/500Medium/HankenGrotesk_500Medium.ttf'),
    HankenSemi: require('@expo-google-fonts/hanken-grotesk/600SemiBold/HankenGrotesk_600SemiBold.ttf'),
    Newsreader: require('@expo-google-fonts/newsreader/400Regular/Newsreader_400Regular.ttf'),
    NewsreaderItalic: require('@expo-google-fonts/newsreader/400Regular_Italic/Newsreader_400Regular_Italic.ttf'),
  });
  const seasonal = useSettings((s) => s.seasonal); const look = useLook(seasonal); const themeId = useSettings((s) => s.theme); const studio = useStudioMode(); const path = usePathname(); useEffect(() => { useWhere.setState({ path }); }, [path]); const base = studio ?? themeId; const wants = look.mode && (base === 'midnight' || base === 'ivory') ? (look.mode === 'dark' ? 'midnight' as const : 'ivory' as const) : base; const theme = useMemo(() => dress(THEMES[wants], look), [wants, look]); useNature(); useRefreshPremium(); const wantSplash = useSettings((s) => s.splash);
  const [intro, setIntro] = useState(!opened && wantSplash && Platform.OS !== 'web' && canDraw());
  const reveal = useCallback(() => { SplashScreen.hideAsync().catch(() => {}); }, []);
  const finish = useCallback(() => { opened = true; setIntro(false); }, []);
  const ready = ok || !!failed;
  useEffect(() => { if (ready && !intro) { opened = true; reveal(); } }, [ready, intro, reveal]);
  useEffect(() => { if (Platform.OS !== 'web') SystemUI.setBackgroundColorAsync(theme.bg).catch(() => {}); }, [theme.bg]);
  useEffect(() => { void refreshAlerts(); startAccount(); startLook(); if (useSettings.getState().reciter.startsWith('mq:')) void loadCatalogue(); }, []);
  // On the web the opening is drawn by the page itself, from the very first frame. Tell it when the app is ready behind it.
  useEffect(() => { if (ready && Platform.OS === 'web') { const id = setTimeout(() => (globalThis as { __ready?: () => void }).__ready?.(), 60); return () => clearTimeout(id); } }, [ready]);
  useEffect(() => { if (Platform.OS === 'web') document.body.dataset.tone = theme.dark ? 'dark' : 'light'; }, [theme.dark]);
  const slide = { animation: 'slide_from_right' as const };
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.bg }}>
      <SafeAreaProvider>
        <ThemeContext.Provider value={theme}><LookContext.Provider value={look}>
          <StatusBar style={intro || theme.dark ? 'light' : 'dark'} />
          {ready ? <View nativeID="stack" style={{ flex: 1 }}><Stack screenLayout={({ children }) => <Dressed>{children}</Dressed>} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg }, animation: 'fade', animationDuration: 260 }}>
            <Stack.Screen name="(tabs)" /><Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
            <Stack.Screen name="player" options={{ animation: 'slide_from_bottom', gestureDirection: 'vertical' }} />
            {['settings', 'worship', 'ayah', 'topic/[id]', 'root/[root]', 'saved', 'translations', 'downloads', 'recite', 'learn', 'mistakes', 'roots', 'reciters', 'reciter/[id]', 'hifz-session/[id]', 'search', 'account', 'groups', 'group/[id]', 'khatm', 'insights', 'premium'].map((n) => <Stack.Screen key={n} name={n} options={slide} />)}
          </Stack></View> : null}
          <PortalHost />
          <FlightLayer />
          {intro ? <Safely onFail={() => { reveal(); finish(); }}><Splash onReady={reveal} onDone={finish} /></Safely> : null}
        </LookContext.Provider></ThemeContext.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
