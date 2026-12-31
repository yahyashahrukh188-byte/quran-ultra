import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { next, previous, resume, seek, setGap, setLoopSurah, toggle, unqueue, usePlayer } from '../src/audio/player';
import { ListenSheet } from '../src/audio/ListenSheet';
import { YourTurn } from '../src/audio/YourTurn';
import { findReciter as reciterById } from '../src/audio/catalogue';
import { AYAHS, BASMALAH, SURAHS, refOf } from '../src/data/quran';
import { translationSync } from '../src/data/translations';
import { Atmosphere } from '../src/design/Atmosphere';
import { F, spring, useTheme } from '../src/design/theme';
import { QuranText } from '../src/reader/QuranText';
import { BookmarkButton } from '../src/reader/AyahSheet';
import { useSettings } from '../src/state/settings';
import { Button, Empty, Glass, IconButton, Row, T, Tap, drop, tick } from '../src/ui/kit';
import { Sheet } from '../src/ui/Sheet';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export default function Player() {
  const th = useTheme(); const router = useRouter(); const ins = useSafeAreaInsets(); const { width, height } = useWindowDimensions(); const p = usePlayer(); const set = useSettings(); const [sheet, setSheet] = useState<'more' | 'queue' | null>(null);
  const s = p.surah ? SURAHS[p.surah - 1] : null; const len = p.ayah !== null ? AYAHS[p.ayah].length : 60; const wide = width > height && width > 860;
  const size = Math.round((len < 60 ? 42 : len < 130 ? 34 : len < 260 ? 27 : len < 520 ? 21 : 16) * (wide || width > 700 ? 1.3 : 1)); const id = set.translations.find((x) => x !== 'translit' && translationSync(x)) ?? 'hilali';
  if (!s) return <View style={{ flex: 1, backgroundColor: th.bg, justifyContent: 'center' }}><Empty title="Nothing is playing" line="Choose a reciter and a surah to begin." action={<Button title="Go to Listen" onPress={() => router.replace('/listen')} />} /></View>;
  const r = p.ayah !== null ? refOf(p.ayah) : null;
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>{th.scene === 'plain' && th.dark ? <View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, blend(`linear-gradient(to bottom, ${hues(s.n)[1]} 0%, ${hues(s.n)[1]} 30%, ${th.bg} 100%)`)]} /> : <Atmosphere scene="desert" veil={0.25} light={[0.5, 0.34]} reach={0.7} density={p.playing ? 1 : 0.5} />}
      <View style={{ paddingTop: ins.top + 4, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center' }}><IconButton name="down" label="Close player" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /><View style={{ flex: 1 }} />{p.ayah !== null ? <BookmarkButton ayah={p.ayah} size={21} /> : null}<IconButton name="book" label="Open in the reader" onPress={() => router.push(`/read?ayah=${p.ayah ?? s.first}`)} /></View>
      <View style={{ alignItems: 'center', paddingHorizontal: 24 }}><T v="arabic" style={{ fontSize: 40, lineHeight: 74, textAlign: 'center' }}>{s.ar}</T><T v="title" center>{s.name}</T><Tap onPress={() => router.push('/reciters')} hitSlop={10} accessibilityLabel={`Reciter ${reciterById(p.reciter).name}. Change`}><T tone="soft" center style={{ marginTop: 4 }}>{reciterById(p.reciter).name}</T></Tap></View>
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 24, overflow: 'hidden' }}>
        <Animated.ScrollView key={p.ayah ?? 'b'} entering={FadeIn.duration(260)} exiting={FadeOut.duration(120)} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 10, maxWidth: 760, alignSelf: 'center' }} showsVerticalScrollIndicator={false}>
          {p.ayah !== null ? <QuranText ayah={p.ayah} size={size} words={p.words} style={{ textAlign: 'center' }} /> : <Text accessibilityLanguage="ar" style={{ fontFamily: F.quran, fontSize: 38, lineHeight: 80, color: th.quran, textAlign: 'center' }}>{BASMALAH}</Text>}
          {p.ayah !== null && set.showTranslation ? <T v="read" tone="soft" center style={{ marginTop: 16, fontSize: len > 520 ? 14 : 16.5, lineHeight: len > 520 ? 21 : 25 }}>{translationSync(id)![p.ayah]}</T> : null}
        </Animated.ScrollView>
      </View>
      {p.error ? <View style={{ alignItems: 'center', gap: 10, paddingHorizontal: 24, paddingBottom: 10 }}><T tone="error" center>{p.error}</T><Button kind="quiet" title="Try again" onPress={resume} /></View> : null}
      {p.turn ? <View style={{ alignItems: 'center', marginBottom: 12 }}><YourTurn /></View> : null}
      <Glass radius={28} style={{ marginHorizontal: 12, marginBottom: Math.max(ins.bottom, 12), maxWidth: 560, width: width - 24, alignSelf: 'center' }}><View style={{ padding: 18, paddingBottom: 12 }}>
        <Scrub value={p.time} max={p.duration} onSeek={seek} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><T v="meta" tone="soft" style={{ fontVariant: ['tabular-nums'] }}>{mmss(p.time)}</T><T v="meta" tone="soft">{r ? `Ayah ${r.ayah} of ${s.count}` : 'Basmalah'}{p.range ? ', repeating' : ''}</T><T v="meta" tone="soft" style={{ fontVariant: ['tabular-nums'] }}>{mmss(p.duration)}</T></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
          <IconButton name="repeat" label={p.loopSurah ? 'Stop repeating the surah' : 'Repeat the surah'} color={p.loopSurah || p.range ? th.gold : th.soft} onPress={() => { tick(); setLoopSurah(!p.loopSurah); }} /><IconButton name="previous" size={26} label="Previous ayah" onPress={previous} />
          <Tap onPress={toggle} scale={0.93} accessibilityLabel={p.playing ? 'Pause' : 'Play'} style={{ width: 68, height: 68, ...drop(th, 34), alignItems: 'center', justifyContent: 'center' }}><Icon name={p.playing && !p.turn ? 'pause' : 'play'} size={29} color={th.onGold} /></Tap>
          <IconButton name="next" size={26} label="Next ayah" onPress={next} /><IconButton name="settings" label="Speed, sleep timer and more" color={p.sleepAt || p.sleepAtEnd || set.rate !== 1 ? th.gold : th.soft} onPress={() => setSheet('more')} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 26, marginTop: 6 }}><Tap onPress={() => setSheet('more')} hitSlop={8} accessibilityLabel={`Speed ${set.rate} times`}><T v="label" tone={set.rate !== 1 ? 'gold' : 'soft'}>{set.rate}× speed</T></Tap><Tap onPress={() => { tick(); setGap(set.gap ? 0 : 1.2); }} hitSlop={8} accessibilityLabel="Repeat after the reciter" accessibilityState={{ selected: set.gap > 0 }}><T v="label" tone={set.gap ? 'gold' : 'soft'}>{set.gap ? 'Pausing for you' : 'Repeat after him'}</T></Tap></View>
        </View></Glass>
      <ListenSheet open={sheet === 'more'} onClose={() => setSheet(null)} onQueue={() => setSheet('queue')} />
      <Sheet open={sheet === 'queue'} onClose={() => setSheet(null)} title="Up next">{p.upNext.length ? p.upNext.map((u, n) => <Row key={n} title={SURAHS[u.surah - 1].name} sub={reciterById(u.reciter).name} right={<IconButton name="close" size={16} color={th.faint} label="Remove" onPress={() => unqueue(n)} />} />) : <T tone="soft">Nothing is waiting. From a reciter’s page, hold a surah and choose “Play after this”.</T>}</Sheet>
    </View>
  );
}
import { Icon } from '../src/ui/Icon';
import { blend, hues } from '../src/ui/Cover';
function Scrub({ value, max, onSeek }: { value: number; max: number; onSeek: (s: number) => void }) {
  const th = useTheme(); const w = useSharedValue(1); const hold = useSharedValue(-1); const big = useSharedValue(0); const frac = max ? Math.min(1, value / max) : 0; const end = (f: number) => { onSeek(f * max); };
  const g = Gesture.Pan().minDistance(0).hitSlop({ vertical: 14 }).onBegin((e) => { hold.value = Math.min(1, Math.max(0, e.x / w.value)); big.value = withSpring(1, spring.tap); }).onUpdate((e) => { hold.value = Math.min(1, Math.max(0, e.x / w.value)); }).onEnd(() => { scheduleOnRN(end, hold.value); }).onFinalize(() => { big.value = withSpring(0, spring.tap); hold.value = -1; });
  const fill = useAnimatedStyle(() => ({ width: `${(hold.value >= 0 ? hold.value : frac) * 100}%` }), [frac]); const rail = useAnimatedStyle(() => ({ height: 3 + 4 * big.value, borderRadius: 4 }));
  return <GestureDetector gesture={g}><View style={{ height: 24, justifyContent: 'center' }} onLayout={(e) => { w.value = e.nativeEvent.layout.width; }} accessibilityRole="adjustable" accessibilityLabel="Position in ayah" accessibilityValue={{ text: `${mmss(value)} of ${mmss(max)}` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => onSeek(Math.min(max, Math.max(0, value + (e.nativeEvent.actionName === 'increment' ? 5 : -5))))}><Animated.View style={[{ backgroundColor: th.line, overflow: 'hidden' }, rail]}><Animated.View style={[{ height: '100%', backgroundColor: th.gold }, fill]} /></Animated.View></View></GestureDetector>;
}
