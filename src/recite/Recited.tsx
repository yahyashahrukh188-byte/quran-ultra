import { memo } from 'react';
import { Platform, Text } from 'react-native';
import { ayahMark, refOf, wordsOf } from '../data/quran';
import { tajweedSpans } from '../data/tajweed';
import { F, useTheme } from '../design/theme';
import { TajweedWord, wordSlices } from '../reader/QuranText';
import { useAir } from '../reader/spacing';
import { useSettings } from '../state/settings';
import type { Slip } from './judge';
import type { Track } from './track';

const SOFT = (Platform.OS === 'web' ? { transitionProperty: 'color, background-color', transitionDuration: '260ms' } : undefined) as object | undefined;
/** The passage as it is being recited: heard words appear, the present one is lit, and a mistake is red. */
export const Recited = memo(function Recited({ track, show, size, live, picked, onPick, onTop }: { track: Track; /** Redraws when it changes. */ beat: number; /** heard: hidden until said. faint: there to read. all: nothing held back. */ show: 'heard' | 'faint' | 'all'; size: number; live: boolean; picked?: string; onPick?: (s: Slip) => void; onTop?: (ayah: number, y: number) => void }) {
  const th = useTheme(); const air = useAir(); const tajweed = useSettings((s) => s.tajweed); const marked = track.marks(); const RED = th.dark ? '#FF7A6B' : '#C4271A';
  return <>{track.list.map((a) => <Text key={a} onLayout={onTop ? (e) => onTop(a, e.nativeEvent.layout.y) : undefined} style={{ textAlign: 'right', writingDirection: 'rtl', marginBottom: size * air.around, ...(Platform.OS === 'web' ? { wordSpacing: `${size * air.word}px` } : {}) } as object} accessibilityLanguage="ar">{wordsOf(a).map((w, n, arr) => {
    const k = track.offset[a] + n; const slip = marked.get(k); const now = live && track.here?.ayah === a && track.here.word === n; const told = k > track.far && k <= track.shown; const said = k <= track.far || show === 'all'; const veil = show === 'heard' && !said && !slip && !told; const red = slip?.sure ? RED : th.gold;
    return <Text key={k} suppressHighlighting onPress={slip && onPick ? () => onPick(slip) : undefined} style={[SOFT, { fontFamily: F.quran, fontSize: size, lineHeight: size * air.line, color: veil ? 'transparent' : slip ? red : now ? th.goldBright : told ? th.gold : said ? th.quran : th.soft, backgroundColor: veil ? th.wash : slip ? (slip.sure ? (picked === slip.id ? 'rgba(226,60,48,0.34)' : 'rgba(226,60,48,0.20)') : th.wash) : now ? th.mark : undefined, ...(slip ? { textDecorationLine: 'underline' as const, textDecorationStyle: slip.sure ? ('solid' as const) : ('dotted' as const), textDecorationColor: red } : {}) }]}>{tajweed && said && !slip && !now ? <TajweedWord text={w} at={wordSlices(a)[n]?.at ?? 0} spans={tajweedSpans(a)} /> : w}{n === arr.length - 1 ? <Text style={{ color: th.gold }}>{'\u00a0'}{ayahMark(refOf(a).ayah)}</Text> : null}{' '}</Text>; })}</Text>)}</>;
});
