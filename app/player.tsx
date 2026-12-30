import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { downloadSurah, keyFor, useDownloads } from '../src/audio/downloads';
import { changeReciter, next, previous, resume, seek, setLoopSurah, setRate, sleepIn, toggle, unqueue, usePlayer } from '../src/audio/player';
import { RECITERS, reciterById } from '../src/audio/reciters';
import { AYAHS, BASMALAH, SURAHS, refOf } from '../src/data/quran';
import { translationSync } from '../src/data/translations';
import { Atmosphere } from '../src/design/Atmosphere';
import { F, spring, useTheme } from '../src/design/theme';
import { QuranText } from '../src/reader/QuranText';
import { BookmarkButton } from '../src/reader/AyahSheet';
import { useSettings } from '../src/state/settings';
import { Button, Choice, Empty, Glass, IconButton, Row, T, Tap, Toggle, tick } from '../src/ui/kit';
import { Sheet } from '../src/ui/Sheet';

const RATES = [0.5, 0.75, 0.9, 1, 1.15, 1.25, 1.5, 2];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export default function Player() {
  const th = useTheme(); const router = useRouter(); const ins = useSafeAreaInsets(); const { width, height } = useWindowDimensions(); const p = usePlayer(); const set = useSettings(); const [sheet, setSheet] = useState<'reciter' | 'more' | 'queue' | null>(null); const dl = useDownloads();
  const s = p.surah ? SURAHS[p.surah - 1] : null; const len = p.ayah !== null ? AYAHS[p.ayah].length : 60; const wide = width > height && width > 860;
  const size = Math.round((len < 60 ? 42 : len < 130 ? 34 : len < 260 ? 27 : len < 520 ? 21 : 16) * (wide || width > 700 ? 1.3 : 1)); const id = set.translations.find((x) => x !== 'translit' && translationSync(x)) ?? 'hilali';
  if (!s) return <View style={{ flex: 1, backgroundColor: th.bg, justifyContent: 'center' }}><Empty title="Nothing is playing" line="Choose a reciter and a surah to begin." action={<Button title="Go to Listen" onPress={() => router.replace('/listen')} />} /></View>;
  const r = p.ayah !== null ? refOf(p.ayah) : null; const k = keyFor(p.reciter, s.n);
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}><Atmosphere light={[0.5, 0.34]} reach={0.7} density={p.playing ? 1 : 0.5} />
      <View style={{ paddingTop: ins.top + 4, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center' }}><IconButton name="down" label="Close player" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /><View style={{ flex: 1 }} />{p.ayah !== null ? <BookmarkButton ayah={p.ayah} size={21} /> : null}<IconButton name="book" label="Open in the reader" onPress={() => router.push(`/read?ayah=${p.ayah ?? s.first}`)} /></View>
      <View style={{ alignItems: 'center', paddingHorizontal: 24 }}><T v="arabic" tone="gold" style={{ fontSize: 40, lineHeight: 74, textAlign: 'center' }}>{s.ar}</T><T v="title" center>{s.name}</T><Tap onPress={() => setSheet('reciter')} hitSlop={10} accessibilityLabel={`Reciter ${reciterById(p.reciter).name}. Change`}><T tone="soft" center style={{ marginTop: 4 }}>{reciterById(p.reciter).name}</T></Tap></View>
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 24, overflow: 'hidden' }}>
        <Animated.ScrollView key={p.ayah ?? 'b'} entering={FadeIn.duration(260)} exiting={FadeOut.duration(120)} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 10, maxWidth: 760, alignSelf: 'center' }} showsVerticalScrollIndicator={false}>
          {p.ayah !== null ? <QuranText ayah={p.ayah} size={size} words={p.words} style={{ textAlign: 'center' }} /> : <Text accessibilityLanguage="ar" style={{ fontFamily: F.quran, fontSize: 38, lineHeight: 80, color: th.quran, textAlign: 'center' }}>{BASMALAH}</Text>}
          {p.ayah !== null && set.showTranslation ? <T v="read" tone="soft" center style={{ marginTop: 16, fontSize: len > 520 ? 14 : 16.5, lineHeight: len > 520 ? 21 : 25 }}>{translationSync(id)![p.ayah]}</T> : null}
        </Animated.ScrollView>
      </View>
      {p.error ? <View style={{ alignItems: 'center', gap: 10, paddingHorizontal: 24, paddingBottom: 10 }}><T tone="error" center>{p.error}</T><Button kind="quiet" title="Try again" onPress={resume} /></View> : null}
      <Glass radius={28} style={{ marginHorizontal: 12, marginBottom: Math.max(ins.bottom, 12), maxWidth: 560, width: width - 24, alignSelf: 'center' }}><View style={{ padding: 18, paddingBottom: 12 }}>
        <Scrub value={p.time} max={p.duration} onSeek={seek} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><T v="meta" tone="soft" style={{ fontVariant: ['tabular-nums'] }}>{mmss(p.time)}</T><T v="meta" tone="soft">{r ? `Ayah ${r.ayah} of ${s.count}` : 'Basmalah'}{p.range ? ', repeating' : ''}</T><T v="meta" tone="soft" style={{ fontVariant: ['tabular-nums'] }}>{mmss(p.duration)}</T></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
          <IconButton name="repeat" label={p.loopSurah ? 'Stop repeating the surah' : 'Repeat the surah'} color={p.loopSurah || p.range ? th.gold : th.soft} onPress={() => { tick(); setLoopSurah(!p.loopSurah); }} /><IconButton name="previous" size={26} label="Previous ayah" onPress={previous} />
          <Tap onPress={toggle} scale={0.93} accessibilityLabel={p.playing ? 'Pause' : 'Play'} style={{ width: 66, height: 66, borderRadius: 33, backgroundColor: th.gold, alignItems: 'center', justifyContent: 'center' }}><Icon name={p.playing ? 'pause' : 'play'} size={29} color={th.onGold} /></Tap>
          <IconButton name="next" size={26} label="Next ayah" onPress={next} /><IconButton name="settings" label="Speed, sleep timer and more" color={p.sleepAt || p.sleepAtEnd || set.rate !== 1 ? th.gold : th.soft} onPress={() => setSheet('more')} />
        </View></View></Glass>
      <Sheet open={sheet === 'reciter'} onClose={() => setSheet(null)} title="Reciter" tall>{RECITERS.map((x) => <Row key={x.id} title={x.name} sub={x.style + (x.timed ? ', follows each word' : '')} right={x.id === p.reciter ? <Icon name="check" size={18} color={th.gold} /> : <View />} onPress={() => { changeReciter(x.id); setSheet(null); }} />)}</Sheet>
      <Sheet open={sheet === 'more'} onClose={() => setSheet(null)} title="Listening">
        <T v="label" tone="soft" style={{ marginBottom: 10 }}>Speed</T><Choice items={RATES.map((x) => ({ key: x, label: `${x}×` }))} value={set.rate} onChange={setRate} />
        <T v="label" tone="soft" style={{ marginBottom: 10, marginTop: 20 }}>Sleep timer</T><Choice<string> items={[{ key: 'off', label: 'Off' }, { key: '10', label: '10 min' }, { key: '20', label: '20 min' }, { key: '30', label: '30 min' }, { key: '60', label: '1 hour' }, { key: 'surah', label: 'End of surah' }]} value={p.sleepAtEnd ? 'surah' : p.sleepAt ? String([10, 20, 30, 60].reduce((a, b) => (Math.abs(b - (p.sleepAt! - Date.now()) / 60000) < Math.abs(a - (p.sleepAt! - Date.now()) / 60000) ? b : a))) : 'off'} onChange={(v) => sleepIn(v === 'off' ? null : v === 'surah' ? 'surah' : Number(v))} />
        <View style={{ height: 14 }} /><Row title="Go on to the next surah" right={<Toggle label="Go on to the next surah" on={set.continuous} onChange={(continuous) => set.set({ continuous })} />} /><Row title="Show translation" right={<Toggle label="Show translation" on={set.showTranslation} onChange={(showTranslation) => set.set({ showTranslation })} />} />
        <Row icon="queue" title="Up next" sub={p.upNext.length ? p.upNext.map((u) => SURAHS[u.surah - 1].name).slice(0, 3).join(', ') : set.continuous && s.n < 114 ? SURAHS[s.n].name : 'Nothing'} onPress={() => setSheet('queue')} />
        <Row icon={dl.done[k] ? 'check' : 'download'} title={dl.done[k] ? 'On this device' : dl.progress[k] !== undefined ? `Downloading, ${Math.round(dl.progress[k] * 100)}%` : 'Download this surah'} sub={dl.failed[k]} onPress={dl.done[k] || dl.progress[k] !== undefined ? undefined : () => void downloadSurah(p.reciter, s.n)} last />
      </Sheet>
      <Sheet open={sheet === 'queue'} onClose={() => setSheet(null)} title="Up next">{p.upNext.length ? p.upNext.map((u, n) => <Row key={n} title={SURAHS[u.surah - 1].name} sub={reciterById(u.reciter).name} right={<IconButton name="close" size={16} color={th.faint} label="Remove" onPress={() => unqueue(n)} />} />) : <T tone="soft">Nothing is waiting. From a reciter’s page, hold a surah and choose “Play after this”.</T>}</Sheet>
    </View>
  );
}
import { Icon } from '../src/ui/Icon';
function Scrub({ value, max, onSeek }: { value: number; max: number; onSeek: (s: number) => void }) {
  const th = useTheme(); const w = useSharedValue(1); const hold = useSharedValue(-1); const big = useSharedValue(0); const frac = max ? Math.min(1, value / max) : 0; const end = (f: number) => { onSeek(f * max); };
  const g = Gesture.Pan().minDistance(0).hitSlop({ vertical: 14 }).onBegin((e) => { hold.value = Math.min(1, Math.max(0, e.x / w.value)); big.value = withSpring(1, spring.tap); }).onUpdate((e) => { hold.value = Math.min(1, Math.max(0, e.x / w.value)); }).onEnd(() => { scheduleOnRN(end, hold.value); }).onFinalize(() => { big.value = withSpring(0, spring.tap); hold.value = -1; });
  const fill = useAnimatedStyle(() => ({ width: `${(hold.value >= 0 ? hold.value : frac) * 100}%` }), [frac]); const rail = useAnimatedStyle(() => ({ height: 3 + 4 * big.value, borderRadius: 4 }));
  return <GestureDetector gesture={g}><View style={{ height: 24, justifyContent: 'center' }} onLayout={(e) => { w.value = e.nativeEvent.layout.width; }} accessibilityRole="adjustable" accessibilityLabel="Position in ayah" accessibilityValue={{ text: `${mmss(value)} of ${mmss(max)}` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => onSeek(Math.min(max, Math.max(0, value + (e.nativeEvent.actionName === 'increment' ? 5 : -5))))}><Animated.View style={[{ backgroundColor: th.line, overflow: 'hidden' }, rail]}><Animated.View style={[{ height: '100%', backgroundColor: th.gold }, fill]} /></Animated.View></View></GestureDetector>;
}
