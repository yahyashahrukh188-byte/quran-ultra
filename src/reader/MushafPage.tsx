import { Fragment, memo, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BASMALAH, PAGE_COUNT, SURAHS, floorIndex, lineStartsOf, pageStart, ayahMark, firstAyahOfPage, juzOf, pageLines, surahOf, type MushafLine } from '../data/quran';
import { basmalahSpans, tajweedSpans } from '../data/tajweed';
import { F, useTheme } from '../design/theme';
import { T } from '../ui/kit';
import { lineEms, useScripts, type Script } from './glyphs';
import { TajweedWord, wordSlices } from './QuranText';
import { SurahBand } from './SurahBand';

const FIT = 17.8; // widest line, in ems, that is set at full size; longer lines are eased down to fit
const FIT_KF = 16.6; // the page fonts carry their own spaces, so a full line is this wide
interface LineProps { kf: ((ayah: number) => Script) | null; opening: ((ayah: number) => Script) | null; em: number; mid: boolean; line: MushafLine; width: number; size: number; height: number; activeAyah: number | null; activeWords: [number, number] | null; picked: number | null; tajweed: boolean; onTap: (ayah: number) => void; onHold: (ayah: number) => void }
const Line = memo(function Line({ kf, opening, em, mid, line, width, size, height, activeAyah, activeWords, picked, tajweed, onTap, onHold }: LineProps) {
  const th = useTheme();
  if (line.kind === 'header') return <SurahBand surah={line.surah} width={width} height={height} />;
  const base = { fontFamily: F.quran, color: th.quran, lineHeight: height, includeFontPadding: false } as const;
  if (line.kind === 'basmalah') return opening ? <View style={{ height, justifyContent: 'center' }}><Text accessibilityLabel={BASMALAH} allowFontScaling={false} style={[base, { fontSize: size * 1.06, textAlign: 'center', writingDirection: 'rtl' }, opening(0).st()]}>{[0, 1, 2, 3].map(opening(0).t).join(' ')}</Text></View> : <View style={{ height, justifyContent: 'center' }}><Text allowFontScaling={false} style={[base, { fontSize: size, textAlign: 'center', writingDirection: 'rtl' }]}>{tajweed ? <TajweedWord text={BASMALAH} at={0} spans={basmalahSpans()} /> : BASMALAH}</Text></View>;
  const fs = Math.min(size, width / (kf ? em + 0.05 : line.em + 0.1)); const space = kf ? 0.07 : 0.24;
  // Gaps between words are real elements, so the light behind an ayah runs unbroken from its first word to its last.
  const lit = (ayah: number) => ayah === activeAyah || ayah === picked; const n = line.words.length;
  return (
    <View style={{ height, width, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center' }}>
      {line.words.map((w, i) => {
        const word = w.ayah === activeAyah && !!activeWords && w.word >= activeWords[0] && w.word < activeWords[1]; const on = lit(w.ayah); const prev = line.words[i - 1]; const at = tajweed ? wordSlices(w.ayah)[w.word]?.at ?? 0 : 0; const r = 7;
        return (
          <Fragment key={`${w.ayah}-${w.word}`}>
            {i ? <View style={[mid ? { width: fs * space } : { flex: 1 }, { height: height * 0.86 }, on && prev.ayah === w.ayah && { backgroundColor: th.greenWash }]} /> : null}
            <Pressable onPress={() => onTap(w.ayah)} onLongPress={() => onHold(w.ayah)} delayLongPress={280} hitSlop={{ left: 3, right: 3 }} accessible={w.word === 0} accessibilityLabel={w.word === 0 ? `${SURAHS[surahOf(w.ayah).n - 1].name}, ayah ${w.ayah - surahOf(w.ayah).first + 1}` : undefined} accessibilityHint="Hold for options"
              style={[{ height: height * 0.86, flexDirection: 'row-reverse', alignItems: 'center', gap: kf ? 0 : fs * 0.16 }, on && { backgroundColor: th.greenWash }, on && (w.word === 0 || i === 0) && { borderTopRightRadius: r, borderBottomRightRadius: r }, on && (!!w.end || i === n - 1) && { borderTopLeftRadius: r, borderBottomLeftRadius: r }]}>
              <Text allowFontScaling={false} style={[base, { fontSize: fs, color: word ? (th.dark ? th.goldBright : th.gold) : th.quran }, kf?.(w.ayah).st(word ? (th.dark ? th.goldBright : th.gold) : undefined)]}>{kf ? kf(w.ayah).t(w.word) : tajweed ? <TajweedWord text={w.text} at={at} spans={tajweedSpans(w.ayah)} /> : w.text}</Text>
              {w.end ? <Text allowFontScaling={false} style={[base, { fontSize: fs, color: th.gold }, kf?.(w.ayah).st(tajweed ? undefined : th.gold)]}>{kf ? kf(w.ayah).end : ayahMark(w.end)}</Text> : null}
            </Pressable>
          </Fragment>);
      })}
    </View>
  );
});

interface Props { page: number; width: number; height: number; /** Room kept clear for the controls above and below. */ inset: [number, number]; labels: boolean; activeAyah: number | null; activeWords: [number, number] | null; picked: number | null; tajweed: boolean; onTap: (ayah: number) => void; onHold: (ayah: number) => void }
/** A page of the Madinah mushaf: the same fifteen lines, broken at the same words. */
export const MushafPage = memo(function MushafPage({ page, width, height, inset, labels, activeAyah, activeWords, picked, tajweed, onTap, onHold }: Props) {
  const lines = useMemo(() => pageLines(page), [page]); const first = firstAyahOfPage(page);
  const kf = useScripts(page, tajweed); const bare = lines.some((l) => l.kind === 'basmalah'); const first1 = useScripts(bare ? 1 : 0, tajweed); const ems = kf ? lineEms(tajweed) : null; let li = lines.length ? floorIndex(lineStartsOf(), pageStart(page)) : 0; useScripts(Math.min(PAGE_COUNT, page + 1), tajweed);
  const room = height - inset[0] - inset[1]; const inner = Math.min(width - 32, room * 0.68, 780); const lh = Math.min(room / 15, inner / 7); const size = kf ? Math.min(inner / FIT_KF, lh / 1.9) : Math.min(inner / FIT, lh / 1.72); const label = { position: 'absolute' as const, width: inner, opacity: labels ? 1 : 0 };
  const has = (l: MushafLine, a: number | null) => a !== null && l.kind === 'text' && l.words[0].ayah <= a && l.words[l.words.length - 1].ayah >= a;
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center', paddingTop: inset[0], paddingBottom: inset[1] }}>
      <View style={[label, { top: inset[0] - 40, flexDirection: 'row', justifyContent: 'space-between' }]}><T v="meta" tone="faint" maxFontSizeMultiplier={1.2}>{surahOf(first).name}</T><T v="meta" tone="faint" maxFontSizeMultiplier={1.2}>Juz {juzOf(first)}</T></View>
      <View style={{ width: inner, height: lh * 15, justifyContent: 'center' }}>
        {lines.map((l, i) => { const a = has(l, activeAyah) ? activeAyah : null; const em = ems && l.kind === 'text' ? ems[li++] / 100 : 0; return <Line key={i} kf={kf} opening={bare ? first1 : null} em={em} mid={l.kind === 'text' && (kf ? page <= 2 || em < 13 : l.centered)} line={l} width={inner} size={size} height={lh} activeAyah={a} activeWords={a === null ? null : activeWords} picked={has(l, picked) ? picked : null} tajweed={tajweed} onTap={onTap} onHold={onHold} />; })}
      </View>
      <View style={[label, { bottom: inset[1] - 44 }]}><T v="meta" tone="faint" center maxFontSizeMultiplier={1.2} style={{ fontVariant: ['lining-nums'] }}>{page}</T></View>
    </View>
  );
});
