import type { ErrorBoundaryProps } from 'expo-router';
import { Platform, Pressable, Text, View } from 'react-native';
/** Shown in place of a page that could not open, so nobody is ever left with an empty screen. Plain on purpose: it must work when nothing else does. */
export function Oops({ error, retry }: ErrorBoundaryProps) {
  const again = () => { if (Platform.OS === 'web') location.assign(`${process.env.EXPO_BASE_URL ?? ''}/index.html`); else void retry(); };
  return <View style={{ flex: 1, backgroundColor: '#050506', justifyContent: 'center', padding: 28, gap: 14 }}><Text style={{ color: '#F0EADC', fontSize: 22 }}>This page could not open</Text><Text style={{ color: '#B3ADA0', fontSize: 16, lineHeight: 24 }}>Check your connection, then try again. Your bookmarks and progress are safe.</Text><Pressable accessibilityRole="button" onPress={again} style={{ minHeight: 52, borderRadius: 14, backgroundColor: '#C8AA70', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#17130A', fontSize: 16 }}>Try again</Text></Pressable><Text selectable style={{ color: '#8A857A', fontSize: 12 }}>{String(error?.message ?? error).slice(0, 300)}</Text></View>;
}
