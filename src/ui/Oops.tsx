import type { ErrorBoundaryProps } from 'expo-router';
import { Platform, Pressable, Text, View } from 'react-native';
/** Shown in place of a page that could not open, so nobody is ever left with an empty screen. Plain on purpose: it must work when nothing else does. */
export function Oops({ error, retry }: ErrorBoundaryProps) {
  const again = () => { if (Platform.OS === 'web') location.assign(`${process.env.EXPO_BASE_URL ?? ''}/index.html`); else void retry(); };
  return <View style={{ flex: 1, backgroundColor: '#F4F7F6', justifyContent: 'center', padding: 28, gap: 14 }}><Text style={{ color: '#0F1513', fontSize: 22 }}>This page could not open</Text><Text style={{ color: '#515C58', fontSize: 16, lineHeight: 24 }}>Check your connection, then try again. Your bookmarks and progress are safe.</Text><Pressable accessibilityRole="button" onPress={again} style={{ minHeight: 52, borderRadius: 26, backgroundColor: '#0B7557', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFFFFF', fontSize: 16 }}>Try again</Text></Pressable><Text selectable style={{ color: '#66716D', fontSize: 12 }}>{String(error?.message ?? error).slice(0, 300)}</Text></View>;
}
