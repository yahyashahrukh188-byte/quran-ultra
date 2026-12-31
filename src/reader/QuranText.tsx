import { memo, useMemo } from 'react';
import { Platform, Text, type StyleProp, type TextStyle } from 'react-native';
import { AYAHS, ayahMark, refOf } from '../data/quran';
import { usePack } from '../data/usePack';
import { RULES, tajweedSpans } from '../data/tajweed';
import { F, useTheme } from '../design/theme';

/** Splits the ayah into words with their character offsets, so colouring never alters the text itself. */
export function wordSlices(ayah: number): { text: string; at: number }[] {
  const out: { text: string; at: number }[] = []; let at = 0;
  for (const w of AYAHS[ayah].split(' ')) { out.push({ text: w, at }); at += w.length + 1; }
  return out;
}
export function TajweedWord({ text, at, spans }: { text: string; at: number; spans: [number, number, number][] }) {
  const th = useTheme(); const end = at + text.length; const parts: { t: string; c?: string }[] = []; let i = at;
  for (const [a, b, r] of spans) { if (b <= at || a >= end) continue; const s = Math.max(a, at), e = Math.min(b, end); if (s > i) parts.push({ t: text.slice(i - at, s - at) }); parts.push({ t: text.slice(s - at, e - at), c: th.dark ? RULES[r].dark : RULES[r].light }); i = e; }
  if (i < end) parts.push({ t: text.slice(i - at) });
  return parts.length === 1 && !parts[0].c ? <>{text}</> : <>{parts.map((p, k) => (p.c ? <Text key={k} style={{ color: p.c }}>{p.t}</Text> : p.t))}</>;
}
/** Words brighten and settle softly as they are recited, in a browser. */
const SOFT = (Platform.OS === 'web' ? { transitionProperty: 'color, background-color', transitionDuration: '240ms' } : undefined) as object | undefined;
interface Props { ayah: number; size: number; words?: [number, number] | null; tajweed?: boolean; onWord?: (w: number) => void; mark?: boolean; style?: StyleProp<TextStyle>; hidden?: (w: number) => boolean; lines?: number; /** Separate words to pick out, as opposed to the run being recited. */ marked?: number[] }
/** One ayah in the King Fahd Complex Uthmani script. */
export const QuranText = memo(function QuranText({ ayah, size, words, tajweed, onWord, mark = true, style, hidden, lines, marked }: Props) {
  const th = useTheme(); const slices = useMemo(() => wordSlices(ayah), [ayah]); const marks = usePack('tajweed', !!tajweed); const spans = useMemo(() => (tajweed && marks ? tajweedSpans(ayah) : []), [ayah, tajweed, marks]);
  const r = refOf(ayah); const plain = !words && !tajweed && !onWord && !hidden && !marked;
  return (
    <Text numberOfLines={lines} accessibilityLanguage="ar" maxFontSizeMultiplier={1.4} accessibilityLabel={AYAHS[ayah]} style={[{ fontFamily: F.quran, fontSize: size, lineHeight: Math.round(size * 2.2), color: th.quran, writingDirection: 'rtl', textAlign: 'right', includeFontPadding: false }, style]}>
      {plain ? AYAHS[ayah] : slices.map((s, i) => { const on = (!!words && i >= words[0] && i < words[1]) || !!marked?.includes(i); const hide = hidden?.(i); return (
        <Text key={i} onPress={onWord ? () => onWord(i) : undefined} suppressHighlighting style={[SOFT, hide ? { color: 'transparent', backgroundColor: th.wash } : on ? { color: th.dark ? th.goldBright : th.gold, backgroundColor: th.greenWash } : undefined]}>
          {tajweed && !on && !hide ? <TajweedWord text={s.text} at={s.at} spans={spans} /> : s.text}{i < slices.length - 1 ? ' ' : ''}
        </Text>); })}
      {mark ? <Text style={{ color: th.brass }}>{'\u00a0'}{ayahMark(r.ayah)}</Text> : null}
    </Text>
  );
});
