import { memo, useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { today } from '../state/library';
import { useSettings } from '../state/settings';
import { minuteOf, skyTimes } from '../worship/prayer';

const DAY = { page: require('../../assets/paper/page-day.jpg'), book: require('../../assets/paper/book-day.jpg'), sheet: require('../../assets/paper/sheet-day.jpg'), leaf: require('../../assets/paper/leaf-day.jpg') };
const NIGHT = { page: require('../../assets/paper/page-night.jpg'), book: require('../../assets/paper/book-night.jpg'), sheet: require('../../assets/paper/sheet-night.jpg'), leaf: require('../../assets/paper/leaf-night.jpg') };
/** True from Maghrib until sunrise, when the page is lit by a lamp and not by the sun. */
export function useEvening() {
  const s = useSettings(); const [now, setNow] = useState(() => new Date()); useEffect(() => { const id = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(id); }, []);
  const day = today(now); const t = useMemo(() => skyTimes(now, s), [day, s.place, s.method, s.hanafiAsr, s.adjust]); const m = minuteOf(now); return m >= t.maghrib || m < t.sunrise; // eslint-disable-line react-hooks/exhaustive-deps
}
/** The paper under the Quran. `page` falls into the spine of the book on its right, or on its left when flipped; `book` is two facing pages; without either it is a loose sheet. */
export const Paper = memo(function Paper({ kind = 'sheet', flip }: { kind?: 'page' | 'book' | 'sheet'; flip?: boolean }) {
  const { width, height } = useWindowDimensions(); const set = useEvening() ? NIGHT : DAY;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: '#E6D9BF' }]} aria-hidden><Image source={kind === 'sheet' && height > width ? set.leaf : set[kind]} resizeMode="cover" fadeDuration={0} style={{ width: '100%', height: '100%', transform: flip ? [{ scaleX: -1 }] : undefined }} /></View>;
});
