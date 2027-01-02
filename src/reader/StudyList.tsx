import { FlashList, type FlashListRef, type ViewToken } from '@shopify/flash-list';
import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Text, View, useWindowDimensions, Platform } from 'react-native';
import { usePlayer } from '../audio/player';
import { BASMALAH, SURAHS, refOf, surahOf, wordsOf } from '../data/quran';
import { chapterWords, type Gloss } from '../data/quranCom';
import { footnote, loadTranslation, translationById, translationSync } from '../data/translations';
import { F, useTheme, edge, WIDE } from '../design/theme';
import { useLibrary } from '../state/library';
import { useSettings } from '../state/settings';
import { Icon } from '../ui/Icon';
import { Rule, T, Tap, TextLink, pane } from '../ui/kit';
import { basmalahSpans, tajweedSpans } from '../data/tajweed';
import { ColouredLine, QuranText, TajweedWord, wordSlices } from './QuranText';
import { useScript } from './glyphs';
import { useAir } from './spacing';

/** The wash moves from ayah to ayah softly in a browser. */
const SMOOTH = Platform.OS === 'web' ? { transitionProperty: 'background-color', transitionDuration: '450ms' } : {};
export interface StudyHandle { go: (i: number) => void; follow: (i: number, through: number) => void }
interface Props { start: number; top: number; bottom: number; onVisible: (i: number) => void; onOpen: (i: number) => void; onToggle: () => void; picked: number | null; goTo: (i: number) => void; onDrag: () => void; flow: boolean; onReady?: () => void }
export const StudyList = forwardRef<StudyHandle, Props>(function StudyList({ start, top, bottom, onVisible, onOpen, onToggle, picked, goTo, onDrag, flow, onReady }, ref) {
  const surah = surahOf(start).n; const from = useRef(start).current; const s = SURAHS[surah - 1]; const { width } = useWindowDimensions(); const pad = edge(width, 1080);
  const list = useRef<FlashListRef<number>>(null); const data = useMemo(() => Array.from({ length: s.count }, (_, i) => s.first + i), [s]);
  const wbw = useSettings((x) => x.wordByWord); const ids = useSettings((x) => x.translations); const [glosses, setGlosses] = useState<{ n: number; w: (Gloss[] | null)[] } | null>(null); const [error, setError] = useState(''); const [, bump] = useState(0);
  useEffect(() => { Promise.all(ids.map(loadTranslation)).then(() => bump((n) => n + 1)); }, [ids]);
  useEffect(() => { if (!wbw) return; let on = true; setError(''); chapterWords(surah).then((w) => on && setGlosses({ n: surah, w })).catch((e: Error) => on && setError(e.message)); return () => { on = false; }; }, [wbw, surah]);
  // Rows differ in height, so a jump first lands on estimates. Watch for a moment and correct it as real heights arrive, unless a finger takes over.
  const landing = useRef(0);
  const land = useCallback(async (index: number) => {
    const mine = ++landing.current;
    for (let n = 0; n < 16; n++) {
      const l = list.current; if (!l || mine !== landing.current) return; const y = l.getLayout(index)?.y;
      if (y === undefined || Math.abs(l.getAbsoluteLastScrollOffset() - (y + l.getFirstItemOffset() - top)) > 3) await l.scrollToIndex({ index, animated: false, viewOffset: -top });
      await new Promise((r) => setTimeout(r, 100));
    }
  }, [top]);
  const move = useCallback((i: number, animated: boolean) => { const t = surahOf(i); if (t.n !== surah) goTo(i); else if (animated) void list.current?.scrollToIndex({ index: i - s.first, animated, viewOffset: -top }); else void land(i - s.first); }, [surah, s, top, land, goTo]);
  // While someone recites, keep the line being read about a third of the way down, sliding rather than jumping.
  const height = useWindowDimensions().height; const settle = useRef(0);
  const glide = useCallback((i: number, through: number) => {
    const l = list.current; if (surahOf(i).n !== surah) { move(i, false); return; } const box = l?.getLayout(i - s.first); if (!l || !box || Date.now() < settle.current) return;
    const arabic = Math.max(60, Math.min(box.height - 60, box.height * (flow ? 1 : 0.72))); const y = box.y + l.getFirstItemOffset() + 30 + arabic * through; const now = l.getAbsoluteLastScrollOffset(); const want = Math.max(0, y - height * 0.34);
    const far = Math.abs(want - now); if (far < 34) return; settle.current = Date.now() + (far > 1400 ? 200 : 520); if (far > 1400) void land(i - s.first); else l.scrollToOffset({ offset: want, animated: true });
  }, [surah, s, move, land, height, flow]);
  useImperativeHandle(ref, () => ({ go: (i) => move(i, false), follow: glide }), [move, glide]);
  const vis = useRef(onVisible); vis.current = onVisible;
  const seen = useRef(({ viewableItems }: { viewableItems: ViewToken<number>[] }) => { const f = viewableItems.find((v) => v.isViewable)?.item; if (f !== undefined && f !== null) vis.current(f); }).current;
  return (
    <FlashList ref={list} key={surah} data={data} extraData={[picked, glosses, ids.join(), wbw, flow]} keyExtractor={String} onLoad={() => { if (from > s.first) void land(from - s.first); onReady?.(); }} onViewableItemsChanged={seen} viewabilityConfig={{ itemVisiblePercentThreshold: 40 }}
      maintainVisibleContentPosition={{ disabled: true }} onScrollBeginDrag={() => { landing.current++; onDrag(); }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 12, paddingBottom: bottom, paddingHorizontal: pad }}
      ListHeaderComponent={<View><SurahOpening surah={surah} />{wbw && error ? <T v="meta" tone="error" center style={{ marginBottom: 16 }}>{error}</T> : null}</View>}
      ListFooterComponent={<SurahEnd surah={surah} goTo={goTo} />}
      renderItem={({ item }) => <AyahBlock ayah={item} picked={picked === item} flow={flow} gloss={!flow && wbw && glosses?.n === surah ? glosses.w[item - s.first] : null} onOpen={onOpen} onToggle={onToggle} />} />
  );
});
/** The end of a surah: the next one is a touch away. */
function SurahEnd({ surah, goTo }: { surah: number; goTo: (i: number) => void }) {
  const th = useTheme(); const next = SURAHS[surah]; const back = SURAHS[surah - 2];
  return <View style={{ paddingTop: 34, paddingBottom: 20, alignItems: 'center', gap: 22 }}>
    {next ? <Tap onPress={() => goTo(next.first)} accessibilityLabel={`Next surah, ${next.name}`} style={{ alignSelf: 'stretch', ...pane(th, 22), paddingVertical: 20, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T v="meta" tone="soft">Next surah</T><T v="title">{next.name}</T></View><T v="arabic" tone="gold" style={{ fontSize: 30, lineHeight: 58 }}>{next.ar}</T></Tap> : null}
    {back ? <TextLink title={`Back to ${back.name}`} onPress={() => goTo(back.first)} /> : null}</View>;
}
/** The first lines of a surah, shown while it slides in, before its full list is ready. */
export function SurahPreview({ surah, top, flow }: { surah: number; top: number; flow: boolean }) {
  const { width } = useWindowDimensions(); const pad = edge(width, 1080); const s = SURAHS[surah - 1]; const none = () => {};
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', paddingTop: top + 12, paddingHorizontal: pad }}><SurahOpening surah={surah} />{Array.from({ length: Math.min(flow ? 5 : 3, s.count) }, (_, i) => <AyahBlock key={i} ayah={s.first + i} picked={false} gloss={null} flow={flow} onOpen={none} onToggle={none} />)}</View>;
}
export function SurahOpening({ surah }: { surah: number }) {
  const s = SURAHS[surah - 1];
  return (
    <View style={{ alignItems: 'center', paddingTop: 30, paddingBottom: 34 }} accessibilityRole="header">
      <T v="arabic" tone="gold" style={{ fontSize: 46, lineHeight: 88, textAlign: 'center' }}>{s.ar}</T>
      <T v="title" center>{s.name}</T><T tone="soft" center style={{ marginTop: 4 }}>{s.meaning}. {s.count} ayahs, revealed in {s.makki ? 'Makkah' : 'Madinah'}</T>
      {s.basmalah ? <Opening /> : null}
    </View>
  );
}
/** The Basmalah at the head of a surah. */
function Opening() {
  const th = useTheme(); const tajweed = useSettings((x) => x.tajweed); const g = useScript(0, tajweed); const at = { fontFamily: F.quran, fontSize: 32, lineHeight: 76, marginTop: 24, color: th.quran, writingDirection: 'rtl' } as const;
  return g ? <Text accessibilityLanguage="ar" accessibilityLabel={BASMALAH} style={[at, { fontSize: 36 }, g.st()]}>{[0, 1, 2, 3].map(g.t).join(' ')}</Text> : <Text accessibilityLanguage="ar" style={at}><ColouredLine text={BASMALAH} spans={basmalahSpans()} /></Text>;
}
const AyahBlock = memo(function AyahBlock({ ayah, picked, gloss, onOpen, onToggle, flow }: { flow: boolean; ayah: number; picked: boolean; gloss: Gloss[] | null; onOpen: (i: number) => void; onToggle: () => void }) {
  const th = useTheme(); const big = useWindowDimensions().width >= WIDE ? 1.28 : 1; const size = Math.round(useSettings((s) => s.arabicSize) * big); const tr = Math.round(useSettings((s) => s.translationSize) * (big > 1 ? 1.15 : 1)); const ids = useSettings((s) => s.translations); const show = useSettings((s) => s.showTranslation); const tajweed = useSettings((s) => s.tajweed);
  const here = usePlayer((s) => s.ayah === ayah && s.surah !== null); const words = usePlayer((s) => (s.ayah === ayah ? s.words : null)); const kept = useLibrary((s) => s.bookmarks.some((b) => b.ayah === ayah)); const note = useLibrary((s) => s.notes[ayah]); const r = refOf(ayah);
  const air = useAir();
  if (flow) return (
    <Tap scale={1} onPress={onToggle} onLongPress={() => onOpen(ayah)} delayLongPress={280} accessibilityLabel={`Ayah ${r.ayah}`} accessibilityHint="Hold for options" style={{ paddingVertical: Math.round(size * air.around), marginHorizontal: -10, paddingHorizontal: 10, borderRadius: 18, backgroundColor: here ? th.greenWash : picked ? th.wash : 'transparent', ...(SMOOTH as object) }}>
      {kept || note ? <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 4 }}>{kept ? <Icon name="bookmark" size={14} color={th.gold} filled /> : null}{note ? <Icon name="note" size={14} color={th.gold} /> : null}</View> : null}
      <QuranText ayah={ayah} size={size} words={words} tajweed={tajweed} style={{ textAlign: 'center' }} />
    </Tap>);
  return (
    <Tap scale={1} onPress={onToggle} onLongPress={() => onOpen(ayah)} delayLongPress={280} accessibilityLabel={`Ayah ${r.ayah}`} accessibilityHint="Hold for options" style={{ paddingVertical: 26, marginHorizontal: -10, paddingHorizontal: 10, borderRadius: 16, backgroundColor: here ? th.greenWash : picked ? th.wash : undefined }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 }}><T v="meta" tone="faint" style={{ fontVariant: ['lining-nums', 'tabular-nums'] }}>{r.surah}:{r.ayah}</T>{kept ? <Icon name="bookmark" size={14} color={th.gold} filled /> : null}{note ? <Icon name="note" size={14} color={th.gold} /> : null}<View style={{ flex: 1 }} /><Tap onPress={() => onOpen(ayah)} hitSlop={14} accessibilityLabel={`Options for ayah ${r.ayah}`}><T v="label" tone="faint" style={{ letterSpacing: 2 }}>•••</T></Tap></View>
      {gloss ? <WordGrid ayah={ayah} gloss={gloss} size={size} active={words} /> : <QuranText ayah={ayah} size={size} words={words} tajweed={tajweed} />}
      {show ? ids.map((id) => { const t = translationSync(id)?.[ayah]; const m = translationById(id); if (!t || !m) return null; const f = footnote(id, ayah); return (
        <View key={id} style={{ marginTop: 20 }}><Text maxFontSizeMultiplier={1.7} style={{ fontFamily: id === 'translit' ? F.readItalic : F.read, fontSize: tr, lineHeight: tr * 1.65, color: th.dark ? '#D5CFC2' : th.soft, writingDirection: m.rtl ? 'rtl' : 'ltr', textAlign: m.rtl ? 'right' : 'left' }}>{plainTranslit(id, t)}</Text>{f ? <T v="meta" tone="faint" style={{ marginTop: 6 }}>{f}</T> : null}{ids.length > 1 ? <T v="meta" tone="faint" style={{ marginTop: 3 }}>{m.title}</T> : null}</View>); }) : null}
      {note ? <View style={{ marginTop: 14, borderLeftWidth: 2, borderLeftColor: th.gold, paddingLeft: 12 }}><T v="body" tone="soft">{note.text}</T></View> : null}
      <Rule style={{ marginTop: 30, marginBottom: -26 }} />
    </Tap>
  );
});
/** Tanzil marks long vowels in its transliteration with HTML. */
export const plainTranslit = (id: string, t: string) => (id === 'translit' ? t.replace(/<[^>]+>/g, '') : t);
export function WordGrid({ ayah, gloss, size, active, onWord }: { ayah: number; gloss: Gloss[]; size: number; active?: [number, number] | null; onWord?: (w: number) => void }) {
  const th = useTheme(); const w = wordsOf(ayah); const tajweed = useSettings((s) => s.tajweed); const at = wordSlices(ayah); const spans = tajweed ? tajweedSpans(ayah) : []; const g = useScript(ayah, tajweed);
  return <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', columnGap: 22, rowGap: 20, paddingTop: 6 }}>{w.map((t, i) => { const on = !!active && i >= active[0] && i < active[1]; return (
    <Tap key={i} disabled={!onWord} onPress={() => onWord?.(i)} style={{ alignItems: 'center', maxWidth: 130, borderRadius: 6, backgroundColor: on ? th.wash : undefined }}><Text accessibilityLanguage="ar" style={{ fontFamily: F.quran, fontSize: size * 0.94, lineHeight: size * 1.9, color: on ? th.goldBright : th.quran, writingDirection: 'rtl', ...(g ? { fontSize: size * 0.94 * g.scale, ...g.st(on ? th.goldBright : undefined) } : {}) }}>{g ? g.t(i) : at[i] ? <TajweedWord text={t} at={at[i].at} spans={spans} /> : t}</Text><T v="meta" tone="soft" center>{gloss[i]?.t}</T></Tap>); })}</View>;
}
