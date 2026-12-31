import { Fragment, memo, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BASMALAH, SURAHS, ayahMark, firstAyahOfPage, juzOf, pageLines, surahOf, type MushafLine } from '../data/quran';
import { tajweedSpans } from '../data/tajweed';
import { F, useTheme } from '../design/theme';
import { T } from '../ui/kit';
import { TajweedWord, wordSlices } from './QuranText';
import { SurahBand } from './SurahBand';

const FIT = 17.3; // widest line, in ems, that is set at full size; longer lines are eased down to fit
interface LineProps { line: MushafLine; width: number; size: number; height: number; activeAyah: number | null; activeWords: [number, number] | null; picked: number | null; tajweed: boolean; onTap: (ayah: number) => void; onHold: (ayah: number) => void }
const Line = memo(function Line({ line, width, size, height, activeAyah, activeWords, picked, tajweed, onTap, onHold }: LineProps) {
  const th = useTheme();
  if (line.kind === 'header') return <SurahBand surah={line.surah} width={width} height={height} />;
  const base = { fontFamily: F.quran, color: th.quran, lineHeight: height, includeFontPadding: false } as const;
  if (line.kind === 'basmalah') return <View style={{ height, justifyContent: 'center' }}><Text allowFontScaling={false} style={[base, { fontSize: size, textAlign: 'center', writingDirection: 'rtl' }]}>{BASMALAH}</Text></View>;
  const fs = Math.min(size, width / (line.em + (size > width / 16 ? 1.6 : 0.1)));
  // Gaps between words are real elements, so the light behind an ayah runs unbroken from its first word to its last.
  const lit = (ayah: number) => ayah === activeAyah || ayah === picked; const n = line.words.length;
  return (
    <View style={{ height, width, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center' }}>
      {line.words.map((w, i) => {
        const word = w.ayah === activeAyah && !!activeWords && w.word >= activeWords[0] && w.word < activeWords[1]; const on = lit(w.ayah); const prev = line.words[i - 1]; const at = tajweed && !word ? wordSlices(w.ayah)[w.word]?.at ?? 0 : 0; const r = 7;
        return (
          <Fragment key={`${w.ayah}-${w.word}`}>
            {i ? <View style={[line.centered ? { width: fs * 0.24 } : { flex: 1 }, { height: height * 0.86 }, on && prev.ayah === w.ayah && { backgroundColor: th.greenWash }]} /> : null}
            <Pressable onPress={() => onTap(w.ayah)} onLongPress={() => onHold(w.ayah)} delayLongPress={280} hitSlop={{ left: 3, right: 3 }} accessible={w.word === 0} accessibilityLabel={w.word === 0 ? `${SURAHS[surahOf(w.ayah).n - 1].name}, ayah ${w.ayah - surahOf(w.ayah).first + 1}` : undefined} accessibilityHint="Hold for options"
              style={[{ height: height * 0.86, flexDirection: 'row-reverse', alignItems: 'center', gap: fs * 0.16 }, on && { backgroundColor: th.greenWash }, on && (w.word === 0 || i === 0) && { borderTopRightRadius: r, borderBottomRightRadius: r }, on && (!!w.end || i === n - 1) && { borderTopLeftRadius: r, borderBottomLeftRadius: r }]}>
              <Text allowFontScaling={false} style={[base, { fontSize: fs, color: word ? (th.dark ? th.goldBright : th.gold) : th.quran }]}>{tajweed && !word ? <TajweedWord text={w.text} at={at} spans={tajweedSpans(w.ayah)} /> : w.text}</Text>
              {w.end ? <Text allowFontScaling={false} style={[base, { fontSize: fs, color: th.gold }]}>{ayahMark(w.end)}</Text> : null}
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
  const room = height - inset[0] - inset[1]; const inner = Math.min(width - 48, room * 0.68, 780); const few = lines.length < 10; /* The two opening pages are set large, as they are in print. */ const lh = few ? Math.min(room / (lines.length + 1.2), inner / 5) : Math.min(room / 15, inner / 7); const size = Math.min((inner / FIT) * (few ? 1.55 : 1), lh / 1.72); const label = { position: 'absolute' as const, width: inner, opacity: labels ? 1 : 0 };
  const has = (l: MushafLine, a: number | null) => a !== null && l.kind === 'text' && l.words[0].ayah <= a && l.words[l.words.length - 1].ayah >= a;
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center', paddingTop: inset[0], paddingBottom: inset[1] }}>
      <View style={[label, { top: inset[0] - 40, flexDirection: 'row', justifyContent: 'space-between' }]}><T v="meta" tone="faint" maxFontSizeMultiplier={1.2}>{surahOf(first).name}</T><T v="meta" tone="faint" maxFontSizeMultiplier={1.2}>Juz {juzOf(first)}</T></View>
      <View style={{ width: inner, height: few ? room : lh * 15, justifyContent: 'center' }}>
        {lines.map((l, i) => { const a = has(l, activeAyah) ? activeAyah : null; return <Line key={i} line={l} width={inner} size={size} height={lh} activeAyah={a} activeWords={a === null ? null : activeWords} picked={has(l, picked) ? picked : null} tajweed={tajweed} onTap={onTap} onHold={onHold} />; })}
      </View>
      <View style={[label, { bottom: inset[1] - 44 }]}><T v="meta" tone="faint" center maxFontSizeMultiplier={1.2} style={{ fontVariant: ['lining-nums'] }}>{page}</T></View>
    </View>
  );
});
