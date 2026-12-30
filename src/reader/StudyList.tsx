import { FlashList, type FlashListRef, type ViewToken } from '@shopify/flash-list';
import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { usePlayer } from '../audio/player';
import { BASMALAH, SURAHS, refOf, surahOf, wordsOf } from '../data/quran';
import { chapterWords, type Gloss } from '../data/quranCom';
import { footnote, loadTranslation, translationById, translationSync } from '../data/translations';
import { F, GUTTER, MEASURE, useTheme } from '../design/theme';
import { useLibrary } from '../state/library';
import { useSettings } from '../state/settings';
import { Icon } from '../ui/Icon';
import { Rule, T, Tap, TextLink } from '../ui/kit';
import { QuranText } from './QuranText';

export interface StudyHandle { go: (i: number) => void; follow: (i: number, through: number) => void }
interface Props { start: number; top: number; bottom: number; onVisible: (i: number) => void; onOpen: (i: number) => void; onToggle: () => void; picked: number | null; goTo: (i: number) => void; onDrag: () => void }
export const StudyList = forwardRef<StudyHandle, Props>(function StudyList({ start, top, bottom, onVisible, onOpen, onToggle, picked, goTo, onDrag }, ref) {
  const [surah, setSurah] = useState(surahOf(start).n); const [from, setFrom] = useState(start); const s = SURAHS[surah - 1]; const { width } = useWindowDimensions(); const pad = Math.max(GUTTER, (width - MEASURE) / 2);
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
  const move = useCallback((i: number, animated: boolean) => { const t = surahOf(i); if (t.n !== surah) { setFrom(i); setSurah(t.n); } else if (animated) void list.current?.scrollToIndex({ index: i - s.first, animated, viewOffset: -top }); else void land(i - s.first); }, [surah, s, top, land]);
  // While someone recites, keep the line being read about a third of the way down, sliding rather than jumping.
  const height = useWindowDimensions().height; const settle = useRef(0);
  const glide = useCallback((i: number, through: number) => {
    const l = list.current; if (surahOf(i).n !== surah) { move(i, false); return; } const box = l?.getLayout(i - s.first); if (!l || !box || Date.now() < settle.current) return;
    const arabic = Math.max(60, Math.min(box.height - 60, box.height * 0.72)); const y = box.y + l.getFirstItemOffset() + 30 + arabic * through; const now = l.getAbsoluteLastScrollOffset(); const want = Math.max(0, y - height * 0.34);
    const far = Math.abs(want - now); if (far < 34) return; settle.current = Date.now() + (far > 1400 ? 200 : 520); if (far > 1400) void land(i - s.first); else l.scrollToOffset({ offset: want, animated: true });
  }, [surah, s, move, land, height]);
  useImperativeHandle(ref, () => ({ go: (i) => move(i, false), follow: glide }), [move, glide]);
  const vis = useRef(onVisible); vis.current = onVisible;
  const seen = useRef(({ viewableItems }: { viewableItems: ViewToken<number>[] }) => { const f = viewableItems.find((v) => v.isViewable)?.item; if (f !== undefined && f !== null) vis.current(f); }).current;
  return (
    <FlashList ref={list} key={surah} data={data} extraData={[picked, glosses, ids.join(), wbw]} keyExtractor={String} onLoad={() => { if (from > s.first) void land(from - s.first); }} onViewableItemsChanged={seen} viewabilityConfig={{ itemVisiblePercentThreshold: 40 }}
      maintainVisibleContentPosition={{ disabled: true }} onScrollBeginDrag={() => { landing.current++; onDrag(); }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 12, paddingBottom: bottom, paddingHorizontal: pad }}
      ListHeaderComponent={<View><SurahOpening surah={surah} />{wbw && error ? <T v="meta" tone="error" center style={{ marginBottom: 16 }}>{error}</T> : null}</View>}
      ListFooterComponent={<View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 30 }}>{surah > 1 ? <TextLink title={`Back to ${SURAHS[surah - 2].name}`} onPress={() => goTo(SURAHS[surah - 2].first)} /> : <View />}{surah < 114 ? <TextLink title={`On to ${SURAHS[surah].name}`} onPress={() => goTo(SURAHS[surah].first)} /> : null}</View>}
      renderItem={({ item }) => <AyahBlock ayah={item} picked={picked === item} gloss={wbw && glosses?.n === surah ? glosses.w[item - s.first] : null} onOpen={onOpen} onToggle={onToggle} />} />
  );
});
export function SurahOpening({ surah }: { surah: number }) {
  const s = SURAHS[surah - 1];
  return (
    <View style={{ alignItems: 'center', paddingTop: 26, paddingBottom: 30 }} accessibilityRole="header">
      <T v="arabic" tone="gold" style={{ fontSize: 46, lineHeight: 88, textAlign: 'center' }}>{s.ar}</T>
      <T v="title" center>{s.name}</T><T tone="soft" center style={{ marginTop: 4 }}>{s.meaning}. {s.count} ayahs, revealed in {s.makki ? 'Makkah' : 'Madinah'}</T>
      {s.basmalah ? <Text accessibilityLanguage="ar" style={{ fontFamily: F.quran, fontSize: 25, lineHeight: 54, marginTop: 24, color: useTheme().quran, writingDirection: 'rtl' }}>{BASMALAH}</Text> : null}
    </View>
  );
}
const AyahBlock = memo(function AyahBlock({ ayah, picked, gloss, onOpen, onToggle }: { ayah: number; picked: boolean; gloss: Gloss[] | null; onOpen: (i: number) => void; onToggle: () => void }) {
  const th = useTheme(); const size = useSettings((s) => s.arabicSize); const tr = useSettings((s) => s.translationSize); const ids = useSettings((s) => s.translations); const show = useSettings((s) => s.showTranslation); const tajweed = useSettings((s) => s.tajweed);
  const here = usePlayer((s) => s.ayah === ayah && s.surah !== null); const words = usePlayer((s) => (s.ayah === ayah ? s.words : null)); const kept = useLibrary((s) => s.bookmarks.some((b) => b.ayah === ayah)); const note = useLibrary((s) => s.notes[ayah]); const r = refOf(ayah);
  return (
    <Tap scale={1} onPress={onToggle} onLongPress={() => onOpen(ayah)} delayLongPress={280} accessibilityLabel={`Ayah ${r.ayah}`} accessibilityHint="Hold for options" style={{ paddingVertical: 20, marginHorizontal: -10, paddingHorizontal: 10, borderRadius: 10, backgroundColor: picked || here ? th.wash : undefined }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 }}><T v="meta" tone="faint" style={{ fontVariant: ['lining-nums', 'tabular-nums'] }}>{r.surah}:{r.ayah}</T>{kept ? <Icon name="bookmark" size={14} color={th.gold} filled /> : null}{note ? <Icon name="note" size={14} color={th.gold} /> : null}<View style={{ flex: 1 }} /><Tap onPress={() => onOpen(ayah)} hitSlop={14} accessibilityLabel={`Options for ayah ${r.ayah}`}><T v="label" tone="faint" style={{ letterSpacing: 2 }}>•••</T></Tap></View>
      {gloss ? <WordGrid ayah={ayah} gloss={gloss} size={size} active={words} /> : <QuranText ayah={ayah} size={size} words={words} tajweed={tajweed} />}
      {show ? ids.map((id) => { const t = translationSync(id)?.[ayah]; const m = translationById(id); if (!t || !m) return null; const f = footnote(id, ayah); return (
        <View key={id} style={{ marginTop: 13 }}><Text maxFontSizeMultiplier={1.7} style={{ fontFamily: id === 'translit' ? F.readItalic : F.read, fontSize: tr, lineHeight: tr * 1.56, color: th.dark ? '#D5CFC2' : th.soft, writingDirection: m.rtl ? 'rtl' : 'ltr', textAlign: m.rtl ? 'right' : 'left' }}>{plainTranslit(id, t)}</Text>{f ? <T v="meta" tone="faint" style={{ marginTop: 6 }}>{f}</T> : null}{ids.length > 1 ? <T v="meta" tone="faint" style={{ marginTop: 3 }}>{m.title}</T> : null}</View>); }) : null}
      {note ? <View style={{ marginTop: 14, borderLeftWidth: 2, borderLeftColor: th.gold, paddingLeft: 12 }}><T v="body" tone="soft">{note.text}</T></View> : null}
      <Rule style={{ marginTop: 22, marginBottom: -20 }} />
    </Tap>
  );
});
/** Tanzil marks long vowels in its transliteration with HTML. */
export const plainTranslit = (id: string, t: string) => (id === 'translit' ? t.replace(/<[^>]+>/g, '') : t);
export function WordGrid({ ayah, gloss, size, active, onWord }: { ayah: number; gloss: Gloss[]; size: number; active?: [number, number] | null; onWord?: (w: number) => void }) {
  const th = useTheme(); const w = wordsOf(ayah);
  return <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', columnGap: 16, rowGap: 10, paddingTop: 6 }}>{w.map((t, i) => { const on = !!active && i >= active[0] && i < active[1]; return (
    <Tap key={i} disabled={!onWord} onPress={() => onWord?.(i)} style={{ alignItems: 'center', maxWidth: 130, borderRadius: 6, backgroundColor: on ? th.wash : undefined }}><Text accessibilityLanguage="ar" style={{ fontFamily: F.quran, fontSize: size * 0.94, lineHeight: size * 1.9, color: on ? th.goldBright : th.quran, writingDirection: 'rtl' }}>{t}</Text><T v="meta" tone="soft" center>{gloss[i]?.t}</T></Tap>); })}</View>;
}
