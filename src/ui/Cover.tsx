import { memo, type ReactNode } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import { SURAHS } from '../data/quran';
import { F } from '../design/theme';
import { T } from './kit';

/** Each surah keeps one pair of colours everywhere, so it can be known at a glance. */
const HUES: [string, string][] = [['#23936D', '#0E5A45'], ['#4C86E8', '#1F3F9E'], ['#A45BD6', '#54258F'], ['#D9644A', '#A3332E'], ['#BF7F22', '#8F5210'], ['#1F959C', '#0B5A6C'], ['#DB5C8B', '#872050'], ['#6D6BF0', '#322C9A'], ['#7A9030', '#485E13'], ['#B56E44', '#6A381D']];
export const hues = (n: number) => HUES[(n * 3 + Math.floor(n / 10)) % HUES.length];
export const blend = (g: string) => (Platform.OS === 'web' ? { backgroundImage: g } : { experimental_backgroundImage: g }) as object;
export const cloth = (n: number, angle = 145) => { const [a, b] = hues(n); return { backgroundColor: b, ...blend(`linear-gradient(${angle}deg, ${a}, ${b})`) } as ViewStyle; };
/** A surah's cover: its colours with its name, or its number where the cover is small. */
export const Cover = memo(function Cover({ n, size, small, r, children }: { n: number; size: number; small?: boolean; r?: number; children?: ReactNode }) {
  const ar = SURAHS[n - 1].ar; const fs = Math.min(size * 0.3, (size * 1.55) / Math.max(4, ar.length));
  return <View style={{ width: size, height: size, borderRadius: r ?? Math.round(size * (small ? 0.24 : 0.12)), borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', ...cloth(n) }}>{children ?? (small ? <T allowFontScaling={false} style={{ fontFamily: F.display, fontSize: size * 0.34, lineHeight: size * 0.46, color: '#FFFFFF', fontVariant: ['lining-nums', 'tabular-nums'] }}>{n}</T> : <T v="arabic" allowFontScaling={false} numberOfLines={1} style={{ fontSize: fs, lineHeight: fs * 2.1, color: '#FFFFFF', textAlign: 'center' }}>{ar}</T>)}</View>;
});
