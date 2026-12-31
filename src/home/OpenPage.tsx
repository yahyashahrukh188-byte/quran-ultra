import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { play, usePlayer } from '../audio/player';
import { PAGE_COUNT, firstAyahOfPage, pageOf, refOf, surahOf } from '../data/quran';
import { inStudio } from '../design/live';
import { Paper } from '../design/Paper';
import { F, PAPER, ThemeContext } from '../design/theme';
import { AyahSheet } from '../reader/AyahSheet';
import { MushafPage } from '../reader/MushafPage';
import { Pager, justSwiped } from '../reader/Pager';
import { useLibrary } from '../state/library';
import { useSettings } from '../state/settings';
import { NameSheet } from '../ui/Greeting';
import { Icon } from '../ui/Icon';
import { IconButton, T, Tap } from '../ui/kit';
import { clock, nextPrayer } from '../worship/prayer';

/** Room above and below the lines for the running head and the page number. */
const EDGE: [number, number] = [46, 50]; const BAR = 60; const FOOT = 196;
const isSpread = (w: number, h: number) => w > h && w >= 900;
/** The same measure as MushafPage uses, so the painted border sits just outside the lines. */
const measure = (w: number, room: number) => Math.min(w - 48, room * 0.68, 780);
const usePlace = () => { const { width, height } = useWindowDimensions(); const ins = useSafeAreaInsets(); const spread = isSpread(width, height); const pw = spread ? width / 2 : width; const free = height - ins.top - BAR - FOOT - EDGE[0] - EDGE[1]; const room = width >= 760 ? Math.max(560, free) : Math.max(((pw - 48) / 9.7) * 15, free); const page = room + EDGE[0] + EDGE[1]; return { width, height, ins, spread, pw, room, page, /* The studio shows only the head of the page, so the parts under it are within reach. */ tall: inStudio ? 330 : ins.top + BAR + page + 104 }; };
/** The page this person is on, or the one being recited to them. */
const useAt = (page: number, spread: boolean) => { const last = useLibrary((s) => s.lastRead?.ayah ?? 0); const p = pageOf(last); return p === page || (spread && p === page + 1) ? last : firstAyahOfPage(page); };

/** Home opens as the Quran itself, at the page where it was left. Pages turn here just as they do in the reader. */
export function OpenPage({ page, onPage }: { page: number; onPage: (p: number) => void }) {
  const { ins, spread, pw, room, page: ph, tall, width } = usePlace(); const router = useRouter(); const name = useSettings((s) => s.name); const tajweed = useSettings((s) => s.tajweed); const [naming, setNaming] = useState(false); const [sheet, setSheet] = useState<number | null>(null);
  const here = usePlayer((s) => (s.surah !== null ? s.ayah : null)); const words = usePlayer((s) => s.words); const last = useLibrary((s) => s.lastRead); const s = useSettings(); const n = useMemo(() => nextPrayer(new Date(), s), [s, page]);  // eslint-disable-line react-hooks/exhaustive-deps
  // Coming back from the reader, the book is open where it was left.
  useFocusEffect(useCallback(() => { const a = useLibrary.getState().lastRead?.ayah; if (a !== undefined) onPage(pageOf(a)); }, [onPage]));
  useEffect(() => { if (here !== null && usePlayer.getState().playing) onPage(pageOf(here)); }, [here, onPage]);
  const open = useCallback((a: number) => { if (!justSwiped()) router.push(`/read?ayah=${a}`); }, [router]); const hold = useCallback((a: number) => { if (!justSwiped()) setSheet(a); }, []);
  const still = useReducedMotion(); const dim = useSharedValue(still || inStudio ? 0 : 1); useEffect(() => { dim.value = withDelay(120, withTiming(0, { duration: 1500, easing: Easing.out(Easing.cubic) })); }, [dim]); const dusk = useAnimatedStyle(() => ({ opacity: dim.value * 0.5 }));
  const inner = measure(pw, room); const index = spread ? (page - 1) >> 1 : page - 1; const top = ins.top + BAR;
  const leaf = (p: number) => <View key={p} style={{ width: pw, height: ph, marginTop: top }}>
    <View pointerEvents="none" style={[frame, { left: (pw - inner) / 2 - 12, right: (pw - inner) / 2 - 12, top: EDGE[0] - 8, bottom: EDGE[1] - 8 }]}><View style={hair} /></View>
    <MushafPage page={p} width={pw} height={ph} inset={EDGE} labels activeAyah={here !== null && Math.abs(pageOf(here) - p) <= 1 ? here : null} activeWords={words} picked={last && pageOf(last.ayah) === p && here === null ? last.ayah : null} tajweed={tajweed} onTap={open} onHold={hold} /></View>;
  return (
    <ThemeContext.Provider value={PAPER}>
      <View style={[{ height: tall, borderBottomLeftRadius: 34, borderBottomRightRadius: 34, overflow: 'hidden', backgroundColor: '#E6D9BF' }]}>
        <Pager near={1} index={index} count={spread ? PAGE_COUNT / 2 : PAGE_COUNT} width={width} onIndex={(k) => onPage(spread ? k * 2 + 1 : k + 1)} render={(k) => <View style={{ flex: 1 }}><Paper kind={spread ? 'book' : 'page'} flip={!spread && k % 2 === 0} /><View style={{ flexDirection: 'row-reverse' }}>{spread ? <>{leaf(k * 2 + 1)}{leaf(k * 2 + 2)}</> : leaf(k + 1)}</View></View>} />
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#3A2408' }, dusk]} />
        <View style={{ position: 'absolute', top: ins.top + 8, left: 24, right: 14, flexDirection: 'row', alignItems: 'center' }}>
          <Tap onPress={() => (name ? router.push('/worship') : setNaming(true))} accessibilityLabel={name ? `As-salamu alaykum ${name}. Prayer times` : 'As-salamu alaykum. Add your name'} style={{ flex: 1 }}><T v="heading" numberOfLines={1} style={{ fontSize: 19, lineHeight: 25 }}>As-salamu alaykum{name ? `, ${name}` : ''}</T><T v="meta" tone="soft" numberOfLines={1}>{!name ? 'Add your name' : n ? `${n.name} at ${clock(n.at)}` : 'Set up prayer times'}</T></Tap>
          <IconButton name="search" label="Search" onPress={() => router.push('/search')} /><IconButton name="settings" label="Settings" onPress={() => router.push('/settings')} />
        </View>
      </View>
      {Platform.OS !== 'web' ? <StatusBar style="dark" /> : null}<NameSheet open={naming} onClose={() => setNaming(false)} /><AyahSheet ayah={sheet} onClose={() => setSheet(null)} />
    </ThemeContext.Provider>
  );
}
const frame: ViewStyle = { position: 'absolute', borderWidth: 2, borderColor: '#B98A34', borderRadius: 5, padding: 2 }; const hair: ViewStyle = { flex: 1, borderWidth: 0.8, borderColor: '#2A5790', borderRadius: 3 };

/** The way into the reader, always under the thumb while the page is in view. */
export function KeepReading({ page, y }: { page: number; y: SharedValue<number> }) {
  const { ins, spread, tall, height, width } = usePlace(); const router = useRouter(); const at = useAt(page, spread); const last = useLibrary((s) => s.lastRead); const active = usePlayer((s) => s.surah !== null); const s = surahOf(at);
  const gone = tall - height + 40; const st = useAnimatedStyle(() => { const k = Math.max(0, Math.min(1, (y.value - Math.max(60, gone)) / 90)); return { opacity: 1 - k, transform: [{ translateY: k * 26 }], pointerEvents: k > 0.6 ? 'none' : 'box-none' }; });
  const low = Math.max(ins.bottom, 12) + 64 + 14; const veil = `linear-gradient(to top, rgba(224,209,180,0.98) ${low + 40}px, rgba(224,209,180,0))`; // On a short screen the lines fade before they reach the button.
  if (active || inStudio) return null; // The player's own bar is there instead.
  return (
    <>{gone > 100 ? <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: low + 130 }, (Platform.OS === 'web' ? { backgroundImage: veil } : { experimental_backgroundImage: veil }) as object, st, { pointerEvents: 'none' }]} /> : null}
    <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: low, alignItems: 'center' }, st]}>
      <View style={{ width: Math.min(width - 28, 460), height: 68, borderRadius: 34, backgroundColor: '#173A2E', flexDirection: 'row', alignItems: 'center', paddingLeft: 26, paddingRight: 8, boxShadow: 'inset 0px 1px 0px rgba(255,255,255,0.22), 0px 16px 30px -12px rgba(40,28,8,0.65)' }}>
        <Tap scale={0.98} onPress={() => router.push(`/read?ayah=${at}`)} accessibilityLabel={`${last ? 'Keep reading' : 'Start reading'}, ${s.name}, ayah ${refOf(at).ayah}`} style={{ flex: 1, height: 68, justifyContent: 'center' }}><T numberOfLines={1} style={{ fontFamily: F.display, fontSize: 21, lineHeight: 27, color: '#FBF0D4' }}>{last ? 'Keep reading' : 'Start reading'}</T><T v="meta" numberOfLines={1} style={{ color: '#CBD9CB' }}>{s.name}, ayah {refOf(at).ayah}</T></Tap>
        <Tap scale={0.92} onPress={() => void play(at)} accessibilityLabel={`Listen from ayah ${refOf(at).ayah}`} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#EBCB7E', alignItems: 'center', justifyContent: 'center' }}><Icon name="play" size={24} color="#2A1E05" filled /></Tap>
      </View>
    </Animated.View></>
  );
}
