import { useLocalSearchParams } from 'expo-router';
import { useRouter } from '../src/ui/go';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { jumpTo, play, stop, toggle, usePlayer } from '../src/audio/player';
import { findReciter as reciterById } from '../src/audio/catalogue';
import { PAGE_COUNT, SURAHS, firstAyahOfPage, indexOfKey, juzOf, pageOf, refOf, surahOf, wordCount } from '../src/data/quran';
import { Atmosphere } from '../src/design/Atmosphere';
import { inStudio } from '../src/design/live';
import { useTheme } from '../src/design/theme';
import { AyahSheet } from '../src/reader/AyahSheet';
import { MushafPage } from '../src/reader/MushafPage';
import { ReadingSheet } from '../src/reader/ReadingSheet';
import { Pager, justSwiped } from '../src/reader/Pager';
import { SurahBar } from '../src/reader/SurahBar';
import { SurahPicker } from '../src/reader/SurahPicker';
import { StudyList, SurahPreview, type StudyHandle } from '../src/reader/StudyList';
import { sitting } from '../src/hifz/schedule';
import { useLibrary } from '../src/state/library';
import { useSettings } from '../src/state/settings';
import { Icon, type IconName } from '../src/ui/Icon';
import { readyBuzz } from '../src/ui/buzz';
import { Glass, IconButton, T, Tap, pane } from '../src/ui/kit';
import { ListenSheet } from '../src/audio/ListenSheet';
import { YourTurn } from '../src/audio/YourTurn';

const INSET: [number, number] = [62, 78];
/** One surah in the pager. A light sketch of its opening slides in with the finger; the full list takes its place at rest. */
function SurahPage({ n, live, start, flow, top, children }: { n: number; live: boolean; start: number; flow: boolean; top: number; children: (onReady: () => void) => ReactNode }) {
  const [full, setFull] = useState(false); useEffect(() => { if (!live) setFull(false); }, [live]);
  return <View style={{ flex: 1 }}>{!full && (!live || start === SURAHS[n - 1].first) ? <SurahPreview surah={n} top={top} flow={flow} /> : null}{live ? children(() => setTimeout(() => setFull(true), 60)) : null}</View>;
}
/** One of the three things to do with the page in front of you. */
function Way({ icon, title, label, onPress }: { icon: IconName; title: string; label: string; onPress: () => void }) { const th = useTheme(); return <Tap onPress={onPress} accessibilityLabel={label} style={{ flex: 1, height: 60, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 16 }}><Icon name={icon} size={23} color={th.gold} /><T v="label" maxFontSizeMultiplier={1.2} style={{ fontSize: 13, lineHeight: 17 }}>{title}</T></Tap>; }
export default function Read() {
  const q = useLocalSearchParams<{ ayah?: string; key?: string }>(); const router = useRouter();
  const target = q.key ? indexOfKey(q.key) ?? 0 : Math.max(0, Math.min(6235, Number(q.ayah ?? useLibrary.getState().lastRead?.ayah ?? 0) || 0));
  const th = useTheme(); const ins = useSafeAreaInsets(); const { width, height } = useWindowDimensions();
  const mode = useSettings((s) => s.readerMode); const tajweed = useSettings((s) => s.tajweed); 
  const [ayah, setAyah] = useState(target); const [page, setPage] = useState(pageOf(target)); const [chrome, setChrome] = useState(true); const [picked, setPicked] = useState<number | null>(q.ayah || q.key ? target : null); const [sheet, setSheet] = useState<number | null>(null); const [prefs, setPrefs] = useState(false); const [sound, setSound] = useState(false); const rate = useSettings((s) => s.rate); const gapOn = useSettings((s) => s.gap > 0);
  const pAyah = usePlayer((s) => s.ayah); const words = usePlayer((s) => s.words); const playing = usePlayer((s) => s.playing); const active = usePlayer((s) => s.surah !== null); const error = usePlayer((s) => s.error);
  const [start, setStart] = useState(target); const [jump, setJump] = useState(0); const [picker, setPicker] = useState(false); const swiped = useSettings((s) => s.swiped); const surahRef = useRef(0); const starts = useRef<Record<number, number>>({}); starts.current[surahOf(start).n] = start; const study = useRef<StudyHandle>(null); const dwell = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spread = width > height && width >= 900; const pw = spread ? width / 2 : width;

  useEffect(() => { activateKeepAwakeAsync('reader').catch(() => {}); return () => { deactivateKeepAwake('reader').catch(() => {}); }; }, []);
  useEffect(() => { if (picked === null) return; const id = setTimeout(() => setPicked(null), 2600); return () => clearTimeout(id); }, [picked]);
  // A page counts as read once it has been open long enough to be read, not when it is flicked past.
  useEffect(() => { if (dwell.current) clearTimeout(dwell.current); if (inStudio) return; dwell.current = setTimeout(() => { const l = useLibrary.getState(); l.pageRead(page); if (spread && page < 604) l.pageRead(page + 1); }, 20000); return () => { if (dwell.current) clearTimeout(dwell.current); }; }, [page, spread]);
  useEffect(() => { if (inStudio) return; const id = setTimeout(() => useLibrary.getState().visit(ayah), 700); return () => clearTimeout(id); }, [ayah]);

  const goPage = useCallback((p: number) => setPage(p), []);
  const goAyah = useCallback((i: number, show = true) => { const same = surahOf(i).n === surahRef.current; setAyah(i); if (show && i !== surahOf(i).first) setPicked(i); setPage(pageOf(i)); if (useSettings.getState().readerMode === 'mushaf') return; if (same && study.current) study.current.go(i); else { setStart(i); setJump((n) => n + 1); } }, []);
  const toSurah = useCallback((k: number) => { const i = SURAHS[k].first; setStart(i); setAyah(i); setPage(pageOf(i)); setPicked(null); if (!useSettings.getState().swiped) useSettings.getState().set({ swiped: true }); }, []);
  const toView = useCallback((k: number) => { const p = spread ? k * 2 + 1 : k + 1; setPage(p); setAyah((a) => (pageOf(a) === p || (spread && pageOf(a) === p + 1) ? a : firstAyahOfPage(p))); }, [spread]);
  // Follow the reciter, until a finger moves the page. A button brings the two together again.
  const [follow, setFollow] = useState(true); const frac = usePlayer((s) => (s.words && s.clips[s.index]?.ayah !== null ? s.words[0] / Math.max(1, wordCount(s.clips[s.index].ayah!)) : s.duration ? Math.round((s.time / s.duration) * 12) / 12 : 0)); const turn = usePlayer((s) => s.turn);
  useEffect(() => { if (playing && pAyah !== null && pageOf(pAyah) === page) setFollow(true); }, [playing]);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pAyah === null || !active || !follow) return; if (mode === 'mushaf') { const p = pageOf(pAyah); if (p !== page && !(spread && p === page + 1)) goPage(p); setAyah(pAyah); } }, [pAyah, follow]);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pAyah !== null && active && follow && mode !== 'mushaf') study.current?.follow(pAyah, Math.min(1, frac)); }, [pAyah, frac, follow, mode, active]);
  const rejoin = () => { setFollow(true); if (pAyah !== null) { if (mode === 'mushaf') goPage(pageOf(pAyah)); else goAyah(pAyah, false); } };

  const k = useSharedValue(1); useEffect(() => { k.value = withTiming(chrome ? 1 : 0, { duration: 220 }); }, [chrome, k]);
  const topStyle = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ translateY: (k.value - 1) * 22 }] })); const botStyle = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ translateY: (1 - k.value) * 22 }] }));
  const tap = useCallback((a: number) => { if (justSwiped()) return; const s = usePlayer.getState(); if (s.playing && s.surah === surahOf(a).n && s.ayah !== a) jumpTo(a); else setChrome((c) => !c); }, []);
  const flip = useCallback(() => { if (!justSwiped()) setChrome((c) => !c); }, []); const loose = useCallback(() => setFollow(false), []);
  const hold = useCallback((a: number) => { if (justSwiped()) return; setPicked(a); setSheet(a); }, []);
  const s = surahOf(ayah); surahRef.current = s.n; const flow = mode === 'flow'; const seenAyah = useCallback((i: number) => { if (surahOf(i).n !== surahRef.current) return; setAyah(i); setPage(pageOf(i)); }, []); const TOP = ins.top + 52; const bodyH = height - ins.top - ins.bottom;
  // The bar covers the surah on the screen. Moving along it moves the page, and the recitation with it when it is this surah.
  const [held, setHeld] = useState<number | null>(null); const pSurah = usePlayer((x) => x.surah); const here = active && pSurah === s.n; const over = active && follow && playing && pSurah === s.n + 1; const seek = useCallback((n: number) => { const i = SURAHS[surahRef.current - 1].first + n - 1; const p = usePlayer.getState(); if (p.surah === surahRef.current) { setFollow(true); jumpTo(i); } goAyah(i, false); if (useSettings.getState().readerMode === 'mushaf') setPage(pageOf(i)); }, [goAyah]);
  const behind = useSettings((x) => x.sceneInReader); const at = () => (mode === 'mushaf' ? firstAyahOfPage(page) : ayah);
  // Reciting begins at once, from the ayah on the screen, and goes on for as long as a good sitting.
  const recite = () => { readyBuzz(); const a = at(); const e = surahOf(a).first + surahOf(a).count - 1; let b = a, n = wordCount(a); while (b < e && n < 500) n += wordCount(++b); router.push(`/recite?from=${a}&to=${b}&go=1`); };
  const memorise = () => { const a = at(); router.push(`/learn?from=${a}&to=${sitting(a, surahOf(a).first + surahOf(a).count - 1, wordCount)}`); };
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>{behind ? <Atmosphere deep scene="night" veil={mode === 'mushaf' ? 0.8 : 0.62} density={0} /> : null}
      {mode === 'mushaf' ? (
        <View style={{ flex: 1, marginTop: ins.top }}><Pager key="pages" near={1} index={spread ? (page - 1) >> 1 : page - 1} count={spread ? PAGE_COUNT / 2 : PAGE_COUNT} width={width} onIndex={toView} onDrag={loose} render={(k) => <View style={{ flexDirection: 'row-reverse' }}>{(spread ? [k * 2 + 1, k * 2 + 2] : [k + 1]).map((item) =>
          <MushafPage key={item} page={item} width={pw} height={bodyH} inset={INSET} labels={!chrome} activeAyah={pAyah !== null && active && pageOf(pAyah) <= item + 1 && pageOf(pAyah) >= item - 1 ? pAyah : null} activeWords={words} picked={picked} tajweed={tajweed} onTap={tap} onHold={hold} />)}</View>} /></View>
      ) : <Pager key="surahs" index={s.n - 1} count={114} width={width} onIndex={toSurah} onDrag={loose} render={(k, live) => <SurahPage n={k + 1} live={live} start={starts.current[k + 1] ?? SURAHS[k].first} flow={flow} top={TOP}>{(onReady) => <StudyList key={`${flow}-${jump}`} ref={k + 1 === s.n ? study : undefined} flow={flow} onReady={onReady} start={starts.current[k + 1] ?? SURAHS[k].first} top={TOP} bottom={ins.bottom + 142} onVisible={seenAyah} onOpen={hold} onToggle={flip} picked={picked} goTo={goAyah} onDrag={loose} />}</SurahPage>} />}

      <Animated.View pointerEvents={chrome ? 'box-none' : 'none'} style={[{ position: 'absolute', top: ins.top + 2, left: 12, right: 12 }, topStyle]}>
        <Glass radius={20} style={{ height: 52, maxWidth: 1080, width: '100%', alignSelf: 'center' }}><View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
          <IconButton name="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <Tap onPress={() => setPicker(true)} accessibilityLabel={`${s.name}, page ${page}. Choose another surah`} style={{ flex: 1, height: 48, justifyContent: 'center' }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}><T v="label" numberOfLines={1}>{s.name}</T><View style={{ transform: [{ rotate: '90deg' }] }}><Icon name="forward" size={12} color={th.gold} /></View></View><T v="meta" tone="soft" center numberOfLines={1} style={{ lineHeight: 16 }}>Page {page}, juz {juzOf(ayah)}</T></Tap>
          <IconButton name="text" label="Reading settings" onPress={() => setPrefs(true)} />
        </View></Glass>
      </Animated.View>
      {active && !turn && !follow && playing ? <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(140)} pointerEvents="box-none" style={{ position: 'absolute', bottom: Math.max(ins.bottom, 10) + 84, left: 0, right: 0, alignItems: 'center' }}>{<Glass radius={22}><Tap onPress={rejoin} accessibilityLabel="Follow the reciter" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 44 }}><Icon name="listen" size={17} color={th.gold} /><T v="label">Follow the reciter</T></Tap></Glass>}</Animated.View> : null}
      <Animated.View pointerEvents={chrome || turn ? 'box-none' : 'none'} style={[{ position: 'absolute', bottom: Math.max(ins.bottom, 10), left: 12, right: 12 }, turn ? { opacity: 1 } : botStyle]}>
        <Glass radius={22} style={{ maxWidth: 1080, width: '100%', alignSelf: 'center' }}>
          {!active && !turn ? <View style={{ paddingHorizontal: 6, paddingTop: mode === 'mushaf' ? 4 : 8, paddingBottom: 4 }}>
            {mode === 'mushaf' ? null : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 26, paddingHorizontal: 12 }}><View style={{ flex: 1 }}><SurahBar surah={s.n} ayah={refOf(ayah).ayah} through={0} onHold={setHeld} onSeek={seek} /></View><T v="meta" tone={held !== null ? 'gold' : 'soft'}>{`Ayah ${held ?? refOf(ayah).ayah} of ${s.count}`}</T></View>}
            <View style={{ flexDirection: 'row' }}><Way icon="play" title="Listen" label={`Listen from ayah ${refOf(ayah).ayah}`} onPress={() => { setFollow(true); void play(ayah); }} /><Way icon="mic" title="Recite" label="Recite from here" onPress={recite} /><Way icon="hifz" title="Memorise" label="Memorise from here" onPress={memorise} /></View></View>
          : turn ? <View style={{ height: 62 }}><YourTurn bare /></View> : <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 6, paddingRight: active ? 4 : 16, height: 66, gap: 6 }}>
            <IconButton name={playing && !turn ? 'pause' : 'play'} label={playing ? 'Pause recitation' : `Play from ayah ${refOf(ayah).ayah}`} color={th.gold} onPress={() => { if (active) { if (!playing) rejoin(); toggle(); } else { setFollow(true); void play(ayah); } }} />
            <View style={{ flex: 1, justifyContent: 'center' }}><SurahBar surah={s.n} ayah={over ? s.count : here && pAyah !== null ? refOf(pAyah).ayah : refOf(ayah).ayah} through={over ? 1 : here ? Math.min(1, frac) : 0} onHold={setHeld} onSeek={seek} />
              <T v="meta" tone={error ? 'error' : 'soft'} numberOfLines={error ? 2 : 1} style={{ marginTop: -3, marginBottom: 2 }} onPress={active ? () => router.push('/player') : undefined}>{held !== null ? <T v="meta" tone="gold">Go to ayah {held} of {s.count}</T> : error ?? <>{over ? `Ayah ${s.count} of ${s.count}` : here && pAyah !== null ? `Ayah ${refOf(pAyah).ayah} of ${s.count}` : `Ayah ${refOf(ayah).ayah} of ${s.count}`}{active ? `, ${here ? '' : `playing ${SURAHS[pSurah! - 1].name}, `}${reciterById(usePlayer.getState().reciter).name}` : ''}</>}</T></View>
            {active ? <><Tap onPress={() => setSound(true)} accessibilityLabel={`Speed ${rate} times. Change speed and pauses`} style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><T v="label" tone={rate !== 1 || gapOn ? 'gold' : 'ink'}>{rate}×</T></Tap><IconButton name="close" size={17} label="Stop listening" color={th.soft} onPress={stop} /></> : <IconButton name="listen" size={20} label="Reciter, speed and pauses" color={th.soft} onPress={() => setSound(true)} style={{ marginRight: -12 }} />}
          </View>}
        </Glass>
      </Animated.View>
      {mode !== 'mushaf' && !swiped && !active && chrome && s.n < 114 ? <Animated.View pointerEvents="none" entering={FadeInDown.delay(900).duration(300)} exiting={FadeOutDown.duration(160)} style={{ position: 'absolute', bottom: Math.max(ins.bottom, 10) + 112, left: 0, right: 0, alignItems: 'center' }}><View style={{ ...pane(th, 20), backgroundColor: th.glass, paddingHorizontal: 16, paddingVertical: 9 }}><T v="meta" tone="soft">Swipe right for {SURAHS[s.n].name}</T></View></Animated.View> : null}
      <SurahPicker open={picker} onClose={() => setPicker(false)} current={s.n} onPick={(i) => goAyah(i)} />
      <ListenSheet open={sound} onClose={() => setSound(false)} />
      <ReadingSheet open={prefs} onClose={() => setPrefs(false)} />
      <AyahSheet ayah={sheet} onClose={() => setSheet(null)} />
    </View>
  );
}
