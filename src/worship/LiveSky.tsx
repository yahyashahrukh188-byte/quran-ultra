import { memo, useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '../design/theme';
import { today } from '../state/library';
import { useSettings } from '../state/settings';
import { hijri, minuteOf, skyTimes } from './prayer';
import { Sky } from './Sky';
const paint = (g: string) => (Platform.OS === 'web' ? { backgroundImage: g } : { experimental_backgroundImage: g }) as object;

/** The sky outside, behind the whole app: blue in the morning, gold before Maghrib, and stars after Isha. Light themes stay in daylight, so dark words are always clear. */
export const LiveSky = memo(function LiveSky({ clear, deep }: { /** To be looked at. Otherwise it is soft, for reading on. */ clear?: boolean; /** Quieter still, behind the Quran text. */ deep?: boolean }) {
  const th = useTheme(); const s = useSettings(); const [now, setNow] = useState(() => new Date()); useEffect(() => { const id = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(id); }, []);
  const day = today(now); const times = useMemo(() => skyTimes(now, s), [day, s.place, s.method, s.hanafiAsr, s.adjust]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = minuteOf(now); const minute = th.dark ? at : Math.max(times.sunrise + 80, Math.min(times.asr, at)); const base = th.dark ? (clear ? '12,27,52' : '14,42,88') : '250,250,247';
  const cover = clear ? (th.dark ? `linear-gradient(to bottom, rgba(${base},0.42) 0%, rgba(${base},0.10) 26%, rgba(${base},0.06) 48%, rgba(${base},0.36) 100%)` : `linear-gradient(to bottom, rgba(${base},0.58), rgba(${base},0.40) 45%, rgba(${base},0.70))`) : `linear-gradient(to bottom, rgba(${base},${th.dark ? (deep ? 0.62 : 0.44) : deep ? 0.80 : 0.68}), rgba(${base},${th.dark ? (deep ? 0.72 : 0.54) : deep ? 0.86 : 0.76}))`;
  return <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden><Sky fill={clear ? 'clear' : 'soft'} times={times} minute={minute} hijriDay={hijri(now, s.hijriOffset).day} style={StyleSheet.absoluteFill as object} /><View style={[StyleSheet.absoluteFill, paint(cover)]} /></View>;
});
