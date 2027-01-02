import { memo, useMemo } from 'react';
import { Platform, Text, type StyleProp, type TextStyle } from 'react-native';
import { AYAHS, ayahMark, refOf } from '../data/quran';
import { tajweedColour, tajweedSpans } from '../data/tajweed';
import { useSettings } from '../state/settings';
import { cutsLetters } from './joins';
import { useScript } from './glyphs';
import { useAir } from './spacing';
import { F, useTheme } from '../design/theme';

/** Splits the ayah into words with their character offsets, so colouring never alters the text itself. */
export function wordSlices(ayah: number): { text: string; at: number }[] {
  const out: { text: string; at: number }[] = []; let at = 0;
  for (const w of AYAHS[ayah].split(' ')) { out.push({ text: w, at }); at += w.length + 1; }
  return out;
}
/** Letters that reach out to the one after them. The others always stand apart from it. */
const REACH = /[بتثجحخسشصضطظعغفقكلمنهيىئـ]/; const JOIN = '\u200D'; const SIGN = /[\p{M}]/u;
const lastLetter = (t: string) => { for (let i = t.length - 1; i >= 0; i--) if (!SIGN.test(t[i])) return t[i]; return ''; };
/** Colours the letters of a word. The letters themselves are never changed: where a browser would break a word at a change of colour, an invisible joiner holds it together. */
export function TajweedWord({ text, at, spans }: { text: string; at: number; spans: [number, number, number][] }) {
  const th = useTheme(); const end = at + text.length; const parts: { t: string; c?: string }[] = []; let i = at; const add = (t: string, c?: string) => { const p = parts[parts.length - 1]; if (p && p.c === c) p.t += t; else if (t) parts.push({ t, c }); };
  for (const [a, b, r] of spans) { if (b <= at || a >= end) continue; const s = Math.max(a, at), e = Math.min(b, end); if (s > i) add(text.slice(i - at, s - at)); add(text.slice(s - at, e - at), tajweedColour(r, th.dark)); i = e; }
  if (i < end) add(text.slice(i - at)); if (parts.length === 1 && !parts[0].c) return <>{text}</>;
  if (cutsLetters()) parts.forEach((p, k) => { const n = parts[k + 1]; if (n && REACH.test(lastLetter(p.t)) && n.t[0] !== 'ء' && n.t[0] !== ' ') { p.t += JOIN; n.t = JOIN + n.t; } });
  return <>{parts.map((p, k) => (p.c ? <Text key={k} style={{ color: p.c }}>{p.t}</Text> : p.t))}</>;
}
const WEB = Platform.OS === 'web';
/** A line that is not an ayah of its own, such as the Basmalah at the head of a surah. */
export function ColouredLine({ text, spans }: { text: string; spans: [number, number, number][] }) { const on = useSettings((s) => s.tajweed); return on ? <TajweedWord text={text} at={0} spans={spans} /> : <>{text}</>; }
/** Words brighten and settle softly as they are recited, in a browser. */
const SOFT = (Platform.OS === 'web' ? { transitionProperty: 'color, background-color', transitionDuration: '240ms' } : undefined) as object | undefined;
interface Props { ayah: number; size: number; words?: [number, number] | null; /** Follows the reader's setting when left out. */ tajweed?: boolean; onWord?: (w: number) => void; mark?: boolean; style?: StyleProp<TextStyle>; hidden?: (w: number) => boolean; lines?: number; /** Separate words to pick out, as opposed to the run being recited. */ marked?: number[] }
/** One ayah in the King Fahd Complex Uthmani script. */
export const QuranText = memo(function QuranText({ ayah, size, words, tajweed: asked, onWord, mark = true, style, hidden, lines, marked }: Props) {
  const th = useTheme(); const liked = useSettings((s) => s.tajweed); const tajweed = asked ?? liked; const air = useAir(); const slices = useMemo(() => wordSlices(ayah), [ayah]); const spans = useMemo(() => (tajweed ? tajweedSpans(ayah) : []), [ayah, tajweed]);
  const g = useScript(ayah, tajweed); const z = g ? size * g.scale : size; const r = refOf(ayah); const plain = Platform.OS === 'web' && !words && !tajweed && !onWord && !hidden && !marked && !g;
  return (
    <Text numberOfLines={lines} accessibilityLanguage="ar" maxFontSizeMultiplier={1.4} accessibilityLabel={AYAHS[ayah]} style={[{ fontFamily: F.quran, fontSize: z, lineHeight: Math.round(size * (lines ? 2.2 : air.line)), ...(WEB ? { wordSpacing: `${(size * air.word).toFixed(1)}px` } : {}), color: th.quran, writingDirection: 'rtl', textAlign: 'right', includeFontPadding: false }, g?.st(), style]}>
      {plain ? AYAHS[ayah] : slices.map((s, i) => { const pair = g && g.t(i + 1) === '' ? i + 1 : i; const on = (!!words && pair >= words[0] && i < words[1]) || !!marked?.some((m) => m === i || m === pair); const hide = hidden?.(i); if (g && !g.t(i)) return null; return (
        <Text key={i} onPress={onWord ? () => onWord(i) : undefined} suppressHighlighting style={[SOFT, hide ? { color: 'transparent', ...g?.st('rgba(0,0,0,0)'), backgroundColor: th.wash } : on ? { color: th.dark ? th.goldBright : th.gold, ...g?.st(th.dark ? th.goldBright : th.gold), backgroundColor: th.greenWash } : undefined]}>
          {g ? g.t(i) : tajweed && !hide ? <TajweedWord text={s.text} at={s.at} spans={spans} /> : s.text}{i < slices.length - 1 ? WEB ? ' ' : <Text style={{ letterSpacing: size * air.word }}> </Text> : ''}
        </Text>); })}
      {mark ? g ? <Text style={tajweed ? undefined : g.st(th.gold)}>{'\u00a0'}{g.end}</Text> : <Text style={{ color: th.gold }}>{'\u00a0'}{ayahMark(r.ayah)}</Text> : null}
    </Text>
  );
});
