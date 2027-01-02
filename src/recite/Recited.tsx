import { memo } from 'react';
import { Platform, Text } from 'react-native';
import { ayahMark, refOf, wordsOf } from '../data/quran';
import { tajweedSpans } from '../data/tajweed';
import { F, useTheme } from '../design/theme';
import { TajweedWord, wordSlices } from '../reader/QuranText';
import { useScript } from '../reader/glyphs';
import { useAir } from '../reader/spacing';
import { useSettings } from '../state/settings';
import type { Slip } from './judge';
import type { Track } from './track';

const SOFT = (Platform.OS === 'web' ? { transitionProperty: 'color, background-color', transitionDuration: '260ms' } : undefined) as object | undefined;
type Show = 'heard' | 'faint' | 'all';
/** The passage as it is being recited: heard words appear, the present one is lit, a mistake is red, and one put right is gold. */
export function Recited({ track, show, size, live, picked, onPick, onTop, until, at, watch }: { /** Words to take care with, as ayah:word. */ watch?: ReadonlySet<string>; track: Track; /** Redraws when it changes. */ beat?: number; /** heard: hidden until said. faint: there to read. all: nothing held back. */ show: Show; size: number; live: boolean; picked?: string; onPick?: (s: Slip) => void; onTop?: (ayah: number, y: number) => void; /** The last ayah to draw. */ until?: number; /** The word being played back, counted along the passage. */ at?: number | null }) {
  const marks = track.marks(); const front = track.front; const gate = track.gate;
  return <>{track.list.filter((a) => until === undefined || a <= until).map((a) => {
    const o = track.offset[a], n = wordsOf(a).length; const mine = [...marks].filter(([k]) => k >= o && k < o + n).map(([k, s]) => [k - o, s] as const); const now = at != null ? at - o : live && track.here?.ayah === a && !(gate && o + track.here.word > front) ? track.here.word : -1;
    return <Line key={a} ayah={a} said={Math.max(-1, Math.min(n, front - o))} told={Math.max(-1, Math.min(n, track.shown - o))} now={now >= 0 && now < n ? now : -1} marks={mine} watch={watch ? wordsOf(a).map((_, k) => k).filter((k) => watch.has(`${a}:${k}`)).join() : ''} show={show} size={size} picked={mine.some(([, s]) => s.id === picked) ? picked : undefined} onPick={onPick} onTop={onTop} />;
  })}</>;
}
interface LineProps { watch: string; ayah: number; said: number; told: number; now: number; marks: (readonly [number, Slip])[]; show: Show; size: number; picked?: string; onPick?: (s: Slip) => void; onTop?: (ayah: number, y: number) => void }
const sameMarks = (a: LineProps['marks'], b: LineProps['marks']) => a.length === b.length && a.every(([k, s], i) => b[i][0] === k && b[i][1].id === s.id && b[i][1].sure === s.sure && b[i][1].fixed === s.fixed);
/** One ayah. It is drawn again only when something in it changes, so a long recitation stays smooth. */
const Line = memo(function Line({ watch, ayah, said, told, now, marks, show, size, picked, onPick, onTop }: LineProps) {
  const th = useTheme(); const air = useAir(); const tajweed = useSettings((s) => s.tajweed); const g = useScript(ayah, tajweed); const RED = th.dark ? '#FF7A6B' : '#C4271A'; const marked = new Map(marks); const care = new Set(watch ? watch.split(',').map(Number) : []);
  return <Text onLayout={onTop ? (e) => onTop(ayah, e.nativeEvent.layout.y) : undefined} style={{ textAlign: 'right', writingDirection: 'rtl', marginBottom: size * air.around, ...(Platform.OS === 'web' ? { wordSpacing: `${size * air.word}px` } : {}) } as object} accessibilityLanguage="ar" accessibilityLabel={g && show !== 'heard' ? wordsOf(ayah).join(' ') : undefined}>{wordsOf(ayah).map((w, n, arr) => {
    if (g && !g.t(n)) return null; const two = g?.t(n + 1) === ''; const slip = marked.get(n) ?? (two ? marked.get(n + 1) : undefined); const red = !!slip?.sure && !slip.fixed; const isNow = now === n || (two && now === n + 1); const helped = n > said && n <= told; const out = n <= said || show === 'all'; const veil = show === 'heard' && !out && !slip && !helped; const ink = red ? RED : th.gold; const flat = veil ? 'rgba(0,0,0,0)' : slip ? ink : isNow ? th.goldBright : helped ? th.gold : out ? undefined : th.soft;
    return <Text key={n} suppressHighlighting onPress={slip && onPick ? () => onPick(slip) : undefined} style={[SOFT, { fontFamily: F.quran, fontSize: g ? size * g.scale : size, lineHeight: size * air.line, color: veil ? 'transparent' : slip ? ink : isNow ? th.goldBright : helped ? th.gold : out ? th.quran : th.soft, backgroundColor: veil ? th.wash : slip ? (red ? (picked === slip.id ? 'rgba(226,60,48,0.34)' : 'rgba(226,60,48,0.20)') : picked === slip.id ? th.mark : th.wash) : isNow ? th.mark : undefined, ...(slip ? { textDecorationLine: 'underline' as const, textDecorationStyle: slip.sure ? ('solid' as const) : ('dotted' as const), textDecorationColor: ink } : care.has(n) && !veil ? { textDecorationLine: 'underline' as const, textDecorationStyle: 'dotted' as const, textDecorationColor: th.gold } : {}) }, g ? { ...g.st(flat), textUnderlineOffset: `${Math.round(size * 0.42)}px` } as object : undefined]}>{g ? g.t(n) : tajweed && out && !slip && !isNow ? <TajweedWord text={w} at={wordSlices(ayah)[n]?.at ?? 0} spans={tajweedSpans(ayah)} /> : w}{n === arr.length - 1 || (two && n === arr.length - 2) ? g ? <Text style={g.st(tajweed ? undefined : th.gold)}>{'\u00a0'}{g.end}</Text> : <Text style={{ color: th.gold }}>{'\u00a0'}{ayahMark(refOf(ayah).ayah)}</Text> : null}{' '}</Text>; })}</Text>;
}, (a, b) => a.ayah === b.ayah && a.watch === b.watch && a.said === b.said && a.told === b.told && a.now === b.now && a.show === b.show && a.size === b.size && a.picked === b.picked && sameMarks(a.marks, b.marks));
