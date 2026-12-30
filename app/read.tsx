import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Platform, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { jumpTo, play, stop, toggle, usePlayer } from '../src/audio/player';
import { findReciter as reciterById } from '../src/audio/catalogue';
import { PAGE_COUNT, firstAyahOfPage, indexOfKey, juzOf, pageOf, refOf, surahOf, wordCount } from '../src/data/quran';
import { useTheme } from '../src/design/theme';
import { AyahSheet } from '../src/reader/AyahSheet';
import { MushafPage } from '../src/reader/MushafPage';
import { ReadingSheet } from '../src/reader/ReadingSheet';
import { StudyList, type StudyHandle } from '../src/reader/StudyList';
import { useLibrary } from '../src/state/library';
import { useSettings } from '../src/state/settings';
import { GildedEdge } from '../src/ui/GildedEdge';
import { Icon } from '../src/ui/Icon';
import { Glass, IconButton, T, Tap } from '../src/ui/kit';
import { ListenSheet } from '../src/audio/ListenSheet';
import { YourTurn } from '../src/audio/YourTurn';

const INSET: [number, number] = [62, 78];
const PAGES = Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);
export default function Read() {
  const q = useLocalSearchParams<{ ayah?: string; key?: string }>(); const router = useRouter();
  const target = q.key ? indexOfKey(q.key) ?? 0 : Math.max(0, Math.min(6235, Number(q.ayah ?? useLibrary.getState().lastRead?.ayah ?? 0) || 0));
  const th = useTheme(); const ins = useSafeAreaInsets(); const { width, height } = useWindowDimensions();
  const mode = useSettings((s) => s.readerMode); const tajweed = useSettings((s) => s.tajweed); const read = useLibrary((s) => s.readPages);
  const [ayah, setAyah] = useState(target); const [page, setPage] = useState(pageOf(target)); const [chrome, setChrome] = useState(true); const [picked, setPicked] = useState<number | null>(q.ayah || q.key ? target : null); const [sheet, setSheet] = useState<number | null>(null); const [prefs, setPrefs] = useState(false); const [sound, setSound] = useState(false); const rate = useSettings((s) => s.rate); const gapOn = useSettings((s) => s.gap > 0);
  const pAyah = usePlayer((s) => s.ayah); const words = usePlayer((s) => s.words); const playing = usePlayer((s) => s.playing); const active = usePlayer((s) => s.surah !== null); const error = usePlayer((s) => s.error);
  const list = useRef<FlatList<number>>(null); const study = useRef<StudyHandle>(null); const dwell = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spread = width > height && width >= 900; const wideRef = useRef(spread); wideRef.current = spread; const pw = spread ? width / 2 : width;

  useEffect(() => { activateKeepAwakeAsync('reader').catch(() => {}); return () => { deactivateKeepAwake('reader').catch(() => {}); }; }, []);
  useEffect(() => { if (picked === null) return; const id = setTimeout(() => setPicked(null), 2600); return () => clearTimeout(id); }, [picked]);
  // A page counts as read once it has been open long enough to be read, not when it is flicked past.
  useEffect(() => { if (dwell.current) clearTimeout(dwell.current); dwell.current = setTimeout(() => { const l = useLibrary.getState(); l.pageRead(page); if (spread && page < 604) l.pageRead(page + 1); }, 20000); return () => { if (dwell.current) clearTimeout(dwell.current); }; }, [page, spread]);
  useEffect(() => { const id = setTimeout(() => useLibrary.getState().visit(ayah), 700); return () => clearTimeout(id); }, [ayah]);

  const goPage = useCallback((p: number, animated = false) => { const i = spread ? (p - 1) & ~1 : p - 1; list.current?.scrollToIndex({ index: i, animated }); setPage(p); }, [spread]);
  const goAyah = useCallback((i: number) => { setAyah(i); setPicked(i); const p = pageOf(i); setPage(p); if (useSettings.getState().readerMode === 'mushaf') goPage(p); else study.current?.go(i); }, [goPage]);
  // Follow the reciter, until a finger moves the page. A button brings the two together again.
  const [follow, setFollow] = useState(true); const frac = usePlayer((s) => (s.words && s.clips[s.index]?.ayah !== null ? s.words[0] / Math.max(1, wordCount(s.clips[s.index].ayah!)) : s.duration ? Math.round((s.time / s.duration) * 12) / 12 : 0)); const turn = usePlayer((s) => s.turn);
  useEffect(() => { if (playing && pAyah !== null && pageOf(pAyah) === page) setFollow(true); }, [playing]);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pAyah === null || !active || !follow) return; if (mode === 'mushaf') { const p = pageOf(pAyah); if (p !== page && !(spread && p === page + 1)) goPage(p, Math.abs(p - page) < 3); setAyah(pAyah); } }, [pAyah, follow]);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pAyah !== null && active && follow && mode === 'study') study.current?.follow(pAyah, Math.min(1, frac)); }, [pAyah, frac, follow, mode, active]);
  const rejoin = () => { setFollow(true); if (pAyah !== null) { if (mode === 'mushaf') goPage(pageOf(pAyah), false); else study.current?.go(pAyah); } };
  const seen = useRef((e: { viewableItems: { item: number }[] }) => { const p = e.viewableItems[0]?.item; if (p) { setPage(p); setAyah((a) => (pageOf(a) === p || (wideRef.current && pageOf(a) === p + 1) ? a : firstAyahOfPage(p))); } }).current;

  const k = useSharedValue(1); useEffect(() => { k.value = withTiming(chrome ? 1 : 0, { duration: 220 }); }, [chrome, k]);
  const topStyle = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ translateY: (k.value - 1) * 22 }] })); const botStyle = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ translateY: (1 - k.value) * 22 }] }));
  const tap = useCallback((a: number) => { const s = usePlayer.getState(); if (s.playing && s.surah === surahOf(a).n && s.ayah !== a) jumpTo(a); else setChrome((c) => !c); }, []);
  const hold = useCallback((a: number) => { setPicked(a); setSheet(a); }, []);
  const s = surahOf(ayah); const TOP = ins.top + 52; const bodyH = height - ins.top - ins.bottom;
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>
      {mode === 'mushaf' ? (
        <FlatList ref={list} extraData={chrome} key={`${spread}-${width}`} data={PAGES} horizontal inverted pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={String} style={{ marginTop: ins.top }}
          initialScrollIndex={spread ? (page - 1) & ~1 : page - 1} getItemLayout={(_, i) => ({ length: pw, offset: pw * i, index: i })} windowSize={3} initialNumToRender={spread ? 2 : 1} maxToRenderPerBatch={2} removeClippedSubviews={Platform.OS === 'android'}
          onScrollBeginDrag={() => setFollow(false)} onViewableItemsChanged={seen} viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          renderItem={({ item }) => <MushafPage page={item} width={pw} height={bodyH} inset={INSET} labels={!chrome} activeAyah={pAyah !== null && active && pageOf(pAyah) <= item + 1 && pageOf(pAyah) >= item - 1 ? pAyah : null} activeWords={words} picked={picked} tajweed={tajweed} onTap={tap} onHold={hold} />} />
      ) : <StudyList ref={study} start={ayah} top={TOP} bottom={ins.bottom + 110} onVisible={(i) => { setAyah(i); setPage(pageOf(i)); }} onOpen={hold} onToggle={() => setChrome((c) => !c)} picked={picked} goTo={goAyah} onDrag={() => setFollow(false)} />}

      <Animated.View pointerEvents={chrome ? 'box-none' : 'none'} style={[{ position: 'absolute', top: ins.top + 2, left: 12, right: 12 }, topStyle]}>
        <Glass radius={20} style={{ height: 52, maxWidth: 680, width: '100%', alignSelf: 'center' }}><View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
          <IconButton name="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <View style={{ flex: 1 }}><T v="label" center numberOfLines={1}>{s.name}</T><T v="meta" tone="soft" center numberOfLines={1} style={{ lineHeight: 16 }}>Page {page}, juz {juzOf(ayah)}</T></View>
          <IconButton name="search" label="Search" size={20} onPress={() => router.push('/search')} /><IconButton name="text" label="Reading settings" onPress={() => setPrefs(true)} />
        </View></Glass>
      </Animated.View>
      {active && !turn && !follow && playing ? <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(140)} pointerEvents="box-none" style={{ position: 'absolute', bottom: Math.max(ins.bottom, 10) + 84, left: 0, right: 0, alignItems: 'center' }}>{<Glass radius={12} style={{ backgroundColor: th.raised }}><Tap onPress={rejoin} accessibilityLabel="Follow the reciter" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 44 }}><Icon name="listen" size={17} color={th.gold} /><T v="label">Follow the reciter</T></Tap></Glass>}</Animated.View> : null}
      <Animated.View pointerEvents={chrome || turn ? 'box-none' : 'none'} style={[{ position: 'absolute', bottom: Math.max(ins.bottom, 10), left: 12, right: 12 }, turn ? { opacity: 1 } : botStyle]}>
        <Glass radius={22} style={{ maxWidth: 680, width: '100%', alignSelf: 'center' }}>
          {turn ? <View style={{ height: 62 }}><YourTurn bare /></View> : <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 6, paddingRight: active ? 4 : 16, height: 62, gap: 4 }}>
            <IconButton name={playing && !turn ? 'pause' : 'play'} label={playing ? 'Pause recitation' : `Play from ayah ${refOf(ayah).ayah}`} color={th.gold} onPress={() => { if (active) { if (!playing) rejoin(); toggle(); } else { setFollow(true); void play(ayah); } }} />
            <View style={{ flex: 1, justifyContent: 'center' }}><GildedEdge read={read} page={page} onPage={(p) => { setFollow(false); if (mode === 'mushaf') { goPage(p); setAyah(firstAyahOfPage(p)); } else goAyah(firstAyahOfPage(p)); }} height={active ? 18 : 24} />
              {active ? <T v="meta" tone={error ? 'error' : 'soft'} numberOfLines={1} style={{ marginTop: 5 }} onPress={() => router.push('/player')}>{error ?? <>{pAyah !== null ? `${refOf(pAyah).surah}:${refOf(pAyah).ayah}, ` : ''}{reciterById(usePlayer.getState().reciter).name}</>}</T> : null}</View>
            {active ? <><Tap onPress={() => setSound(true)} accessibilityLabel={`Speed ${rate} times. Change speed and pauses`} style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><T v="label" tone={rate !== 1 || gapOn ? 'gold' : 'ink'}>{rate}×</T></Tap><IconButton name="close" size={17} label="Stop listening" color={th.soft} onPress={stop} /></> : <IconButton name="listen" size={20} label="Reciter, speed and pauses" color={th.soft} onPress={() => setSound(true)} style={{ marginRight: -12 }} />}
          </View>}
        </Glass>
      </Animated.View>
      <ListenSheet open={sound} onClose={() => setSound(false)} />
      <ReadingSheet open={prefs} onClose={() => setPrefs(false)} />
      <AyahSheet ayah={sheet} onClose={() => setSheet(null)} />
    </View>
  );
}
