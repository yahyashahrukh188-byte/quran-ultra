import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Platform, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { jumpTo, play, toggle, usePlayer } from '../src/audio/player';
import { reciterById } from '../src/audio/reciters';
import { PAGE_COUNT, SURAHS, firstAyahOfPage, indexOfKey, juzOf, pageOf, refOf, surahOf } from '../src/data/quran';
import { useTheme } from '../src/design/theme';
import { AyahSheet } from '../src/reader/AyahSheet';
import { MushafPage } from '../src/reader/MushafPage';
import { ReadingSheet } from '../src/reader/ReadingSheet';
import { StudyList, type StudyHandle } from '../src/reader/StudyList';
import { useLibrary } from '../src/state/library';
import { useSettings } from '../src/state/settings';
import { GildedEdge } from '../src/ui/GildedEdge';
import { Glass, IconButton, T } from '../src/ui/kit';

const INSET: [number, number] = [62, 78];
const PAGES = Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);
export default function Read() {
  const q = useLocalSearchParams<{ ayah?: string; key?: string }>(); const router = useRouter();
  const target = q.key ? indexOfKey(q.key) ?? 0 : Math.max(0, Math.min(6235, Number(q.ayah ?? useLibrary.getState().lastRead?.ayah ?? 0) || 0));
  const th = useTheme(); const ins = useSafeAreaInsets(); const { width, height } = useWindowDimensions();
  const mode = useSettings((s) => s.readerMode); const tajweed = useSettings((s) => s.tajweed); const read = useLibrary((s) => s.readPages);
  const [ayah, setAyah] = useState(target); const [page, setPage] = useState(pageOf(target)); const [chrome, setChrome] = useState(true); const [picked, setPicked] = useState<number | null>(q.ayah || q.key ? target : null); const [sheet, setSheet] = useState<number | null>(null); const [prefs, setPrefs] = useState(false);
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
  // Follow the reciter.
  useEffect(() => { if (pAyah === null || !playing) return; if (mode === 'mushaf') { const p = pageOf(pAyah); if (p !== page) goPage(p, Math.abs(p - page) < 3); } else study.current?.follow(pAyah); setAyah(pAyah); }, [pAyah]);  // eslint-disable-line react-hooks/exhaustive-deps
  const seen = useRef((e: { viewableItems: { item: number }[] }) => { const p = e.viewableItems[0]?.item; if (p) { setPage(p); setAyah((a) => (pageOf(a) === p || (wideRef.current && pageOf(a) === p + 1) ? a : firstAyahOfPage(p))); } }).current;

  const k = useSharedValue(1); useEffect(() => { k.value = withTiming(chrome ? 1 : 0, { duration: 220 }); }, [chrome, k]);
  const topStyle = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ translateY: (k.value - 1) * 22 }] })); const botStyle = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ translateY: (1 - k.value) * 22 }] }));
  const tap = useCallback((a: number) => { const s = usePlayer.getState(); if (s.playing && s.surah === surahOf(a).n && s.ayah !== a) jumpTo(a); else setChrome((c) => !c); }, []);
  const hold = useCallback((a: number) => { setPicked(a); setSheet(a); }, []);
  const s = surahOf(ayah); const TOP = ins.top + 52; const bodyH = height - ins.top - ins.bottom;
  const following = active && usePlayer.getState().surah !== null;
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>
      {mode === 'mushaf' ? (
        <FlatList ref={list} extraData={chrome} key={`${spread}-${width}`} data={PAGES} horizontal inverted pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={String} style={{ marginTop: ins.top }}
          initialScrollIndex={spread ? (page - 1) & ~1 : page - 1} getItemLayout={(_, i) => ({ length: pw, offset: pw * i, index: i })} windowSize={3} initialNumToRender={spread ? 2 : 1} maxToRenderPerBatch={2} removeClippedSubviews={Platform.OS === 'android'}
          onViewableItemsChanged={seen} viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          renderItem={({ item }) => <MushafPage page={item} width={pw} height={bodyH} inset={INSET} labels={!chrome} activeAyah={pAyah !== null && active && pageOf(pAyah) <= item + 1 && pageOf(pAyah) >= item - 1 ? pAyah : null} activeWords={words} picked={picked} tajweed={tajweed} onTap={tap} onHold={hold} />} />
      ) : <StudyList ref={study} start={ayah} top={TOP} bottom={ins.bottom + 110} onVisible={(i) => { setAyah(i); setPage(pageOf(i)); }} onOpen={hold} onToggle={() => setChrome((c) => !c)} picked={picked} goTo={goAyah} />}

      <Animated.View pointerEvents={chrome ? 'box-none' : 'none'} style={[{ position: 'absolute', top: ins.top + 2, left: 12, right: 12 }, topStyle]}>
        <Glass radius={20} style={{ height: 52, maxWidth: 680, width: '100%', alignSelf: 'center' }}><View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
          <IconButton name="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <View style={{ flex: 1 }}><T v="label" center numberOfLines={1}>{s.name}</T><T v="meta" tone="soft" center numberOfLines={1} style={{ lineHeight: 16 }}>Page {page}, juz {juzOf(ayah)}</T></View>
          <IconButton name="search" label="Search" size={20} onPress={() => router.push('/search')} /><IconButton name="text" label="Reading settings" onPress={() => setPrefs(true)} />
        </View></Glass>
      </Animated.View>
      <Animated.View pointerEvents={chrome ? 'box-none' : 'none'} style={[{ position: 'absolute', bottom: Math.max(ins.bottom, 10), left: 12, right: 12 }, botStyle]}>
        <Glass radius={22} style={{ maxWidth: 680, width: '100%', alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 6, paddingRight: 16, height: 62, gap: 6 }}>
            <IconButton name={playing ? 'pause' : 'play'} label={playing ? 'Pause recitation' : `Play from ayah ${refOf(ayah).ayah}`} color={th.gold} onPress={() => { if (following) toggle(); else void play(ayah); }} />
            <GildedEdge read={read} page={page} onPage={(p) => { if (mode === 'mushaf') { goPage(p); setAyah(firstAyahOfPage(p)); } else goAyah(firstAyahOfPage(p)); }} height={active ? 18 : 24} style={{ flex: 1, marginBottom: active ? 18 : 0 }} />
          </View>
          {active ? <T v="meta" tone={error ? 'error' : 'soft'} numberOfLines={1} style={{ position: 'absolute', left: 56, right: 16, bottom: 7 }} onPress={() => router.push('/player')}>{error ?? <>{pAyah !== null ? `${SURAHS[refOf(pAyah).surah - 1].name} ${refOf(pAyah).surah}:${refOf(pAyah).ayah}, ` : ''}{reciterById(usePlayer.getState().reciter).name}</>}</T> : null}
        </Glass>
      </Animated.View>
      <ReadingSheet open={prefs} onClose={() => setPrefs(false)} />
      <AyahSheet ayah={sheet} onClose={() => setSheet(null)} />
    </View>
  );
}
