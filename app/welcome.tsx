import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Atmosphere } from '../src/design/Atmosphere';
import { useTheme } from '../src/design/theme';
import { useSettings } from '../src/state/settings';
import { Rosette } from '../src/ui/Rosette';
import { Button, T, TextLink, styles } from '../src/ui/kit';

/** The first thing anyone sees: a greeting, their name, and a choice. An account is never required. */
export default function Welcome() {
  const th = useTheme(); const router = useRouter(); const ins = useSafeAreaInsets(); const { height, width } = useWindowDimensions(); const reduced = useReducedMotion(); const [name, setName] = useState(useSettings.getState().name);
  const go = (to: string) => { useSettings.getState().set({ welcomed: true, name: name.trim().slice(0, 30) }); router.replace('/'); if (to !== '/') setTimeout(() => router.push(to), 30); };
  const come = (n: number) => (reduced ? undefined : FadeInDown.delay(120 + n * 90).duration(520)); const size = Math.min(width * 0.56, height * 0.27, 260);
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}><View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}><Atmosphere clear scene="night" height={height} light={[0.5, 0.22]} reach={0.7} density={0.9} pattern={0.5} /></View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: 28, paddingTop: ins.top + height * 0.05, paddingBottom: ins.bottom + 22, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <View style={{ alignItems: 'center' }}>
          <Animated.View entering={reduced ? undefined : FadeIn.duration(900)}><Rosette size={size} /></Animated.View>
          <Animated.View entering={come(1)}><T v="arabic" tone="gold" center accessibilityLabel="As-salamu alaykum" style={{ fontSize: 42, lineHeight: 84, marginTop: 10 }}>ٱلسَّلَامُ عَلَيۡكُمۡ</T></Animated.View>
          <Animated.View entering={come(2)}><T v="title" center>Peace be upon you</T><T tone="soft" center style={{ marginTop: 8, maxWidth: 320 }}>Read, listen and memorise the Quran, a little every day.</T></Animated.View>
        </View>
        <Animated.View entering={come(3)} style={{ gap: 12, paddingTop: 30 }}>
          <TextInput value={name} onChangeText={setName} placeholder="Your name (optional)" placeholderTextColor={th.faint} accessibilityLabel="Your name, optional" autoCapitalize="words" maxLength={30} returnKeyType="done" style={[styles(th).field, { textAlign: 'center', minHeight: 54, borderRadius: 12 }]} />
          <Button title="Start reading" onPress={() => go('/')} style={{ minHeight: 54, borderRadius: 12 }} /><Button kind="quiet" title="Create an account" onPress={() => go('/account?mode=up')} style={{ minHeight: 54, borderRadius: 12 }} />
          <View style={{ alignItems: 'center', paddingTop: 8, gap: 10 }}><TextLink title="I already have an account" onPress={() => go('/account?mode=in')} /><T v="meta" tone="faint" center>An account is only needed for groups.</T></View>
        </Animated.View>
      </ScrollView></KeyboardAvoidingView></View>
  );
}
