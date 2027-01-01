import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTime } from '../design/live';
import type { Bag } from '../design/look';
import { useTheme } from '../design/theme';
import { moment, moonAge, phaseName } from '../design/when';
import { useShown } from '../design/LookContext';
import { useSettings } from '../state/settings';
import { hijri } from '../worship/prayer';
import { T } from '../ui/kit';
import { rgba } from './Box';
import { Moon } from './Moon';

const arabic = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]); const DAY = 86400000;
/** The Gregorian day on which a day of Ramadan falls, this year's or the next one to come. */
function ramadanDay(day: number, from: Date, off: number): Date { const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() - 30, 12); for (let i = 0; i < 400; i++) { const h = hijri(d, off); if (h.month === 9 && h.day === day) return new Date(d); d.setDate(d.getDate() + 1); } return from; }
/**
 * The Moon over the nights of the month, along a gentle arc. In `real` every globe is lit as the Moon truly is on that evening. In
 * `overview` the whole cycle is laid across the arc, full in the middle, as an ornament.
 */
export function MoonArc({ p }: { p: Bag }) {
  const th = useTheme(); const s = useSettings(); const shift = useShown().season?.shift ?? 0; const now = useTime(60000); const m = moment(now, s, shift); const [w, setW] = useState(0); const [slide, setSlide] = useState(0); const num = (k: string) => p[k] as number; const on = (k: string) => p[k] === true;
  const off = s.hijriOffset || shift; const manual = p.date === 'manual'; const base = useMemo(() => (manual ? ramadanDay(num('day'), now, off) : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)), [manual, p.day, off, m.eve.day, now.getDate()]); // eslint-disable-line react-hooks/exhaustive-deps
  const wide = p.size2 !== 'compact'; const count = wide ? num('count') : Math.min(5, num('count')); const half = (count - 1) / 2; const size = num('size') * (wide ? 1 : 0.8), big = size * (1 + num('grow') / 100), arc = num('arc') * (wide ? 1 : 0.5), fast = num('speed') / 100; const still = fast === 0;
  const gold = th.gold; const wire = (p.lineTint as string) || gold; const step = w ? (Math.min(w - size * 0.9, (w - size * 0.9) * (num('gap') / 100)) / Math.max(1, count - 1)) * 1 : 0; const top = big * 0.12 + 4; const lineY = top + big + 12; const numY = lineY + 12; const tall = numY + (on('days') ? num('daySize') + 24 : 8) + arc * 0.9 + (on('caption') ? 24 : 0);
  const at = (k: number) => ({ x: w / 2 + k * step, y: arc * (k / Math.max(1, half)) ** 2 * 0.9 }); const grown = (k: number) => size + (big - size) * Math.exp(-(k * k) / 0.55);
  const drag = useRef({ from: 0, step: 1 }); drag.current.step = step || 1; const pan = useRef(PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4, onPanResponderGrant: () => { setSlide((v) => { drag.current.from = v; return v; }); }, onPanResponderMove: (_, g) => { const n = Math.round(drag.current.from - g.dx / drag.current.step); setSlide(Math.max(-29, Math.min(29, n))); } })).current;
  useEffect(() => { if (!slide) return; const id = setTimeout(() => setSlide(0), 9000); return () => clearTimeout(id); }, [slide]);
  const ease = (still ? {} : { transitionProperty: 'transform, opacity', transitionDuration: `${Math.round(620 / fast)}ms`, transitionTimingFunction: 'cubic-bezier(.22,.8,.24,1)' }) as ViewStyle; const days = Array.from({ length: count + 2 }, (_, i) => i - Math.ceil(half) - 1 + slide + (Number.isInteger(half) ? 0 : 0));
  const info = (d: number) => { const date = new Date(base.getTime() + d * DAY); const h = hijri(date, off); const age = p.mode === 'real' ? moonAge(manual ? new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(m.marks.maghrib / 60) + 1) : new Date(now.getTime() + d * DAY)) : Math.min(0.965, Math.max(0.035, 0.5 + ((d - slide) / (count + 0.9)) * 0.98)); return { h, age }; }; const centre = info(slide); const only = p.month === 'ramadan';
  return <View {...pan.panHandlers} accessible accessibilityRole="image" accessibilityLabel={`${centre.h.day} ${centre.h.monthName}. ${phaseName(p.mode === 'real' ? centre.age : 0.5)}`} onLayout={(e) => { const v = e.nativeEvent.layout.width; if (Math.abs(v - w) > 1) setW(v); }} style={{ height: tall, ...(Platform.OS === 'web' ? ({ touchAction: 'pan-y' } as object) : {}) }}>
    {w ? <>
      {on('line') ? <Svg width={w} height={tall} style={{ position: 'absolute' }}><Defs><LinearGradient id="ml" x1={0} y1={0} x2={w} y2={0} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={wire} stopOpacity={0} /><Stop offset="0.2" stopColor={wire} stopOpacity={0.55} /><Stop offset="0.5" stopColor={wire} stopOpacity={0.95} /><Stop offset="0.8" stopColor={wire} stopOpacity={0.55} /><Stop offset="1" stopColor={wire} stopOpacity={0} /></LinearGradient></Defs><Path d={`M${at(-half).x - step * 0.6} ${lineY + at(-half - 0.6).y}${Array.from({ length: 40 }, (_, i) => { const k = -half - 0.6 + ((half * 2 + 1.2) * (i + 1)) / 40; return `L${at(k).x.toFixed(1)} ${(lineY + at(k).y).toFixed(1)}`; }).join('')}`} fill="none" stroke="url(#ml)" strokeWidth={num('thick')} /></Svg> : null}
      {days.map((d) => { const k = d - slide; const { h, age } = info(d); const a = at(k); const z = grown(k); const far = Math.abs(k) > half + 0.01; const fade = far ? 0 : Math.abs(k) >= half && count > 4 ? 0.55 : 1; const mid = k === 0; const hide = only && h.month !== 9;
        return <View key={d} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, opacity: hide ? 0 : fade, transform: [{ translateX: a.x }, { translateY: a.y }], ...ease }}>
          <View style={{ position: 'absolute', left: -big / 2, top: top + (big - big) / 2, width: big, height: big, alignItems: 'center', justifyContent: 'flex-end' }}><View style={{ transform: [{ scale: z / big }], transformOrigin: 'bottom', ...ease }}><Moon size={big} age={age} texture={num('texture')} bright={num('bright')} dark={num('dark')} tilt={num('tilt')} glow={mid ? num('glow') * 1.3 : num('glow') * 0.55} tint={p.tint as string | undefined} drawn={p.look === 'drawn'} /></View></View>
          {on('dots') ? <Svg width={26} height={26} style={{ position: 'absolute', left: -13, top: lineY - 13 }}><Circle cx={13} cy={13} r={mid ? 9 : 5} fill={wire} fillOpacity={mid ? 0.24 : 0.14} /><Circle cx={13} cy={13} r={mid ? 3 : 2} fill={mid ? '#FFF6DE' : wire} /></Svg> : null}
          {on('days') && !(Math.abs(k) >= half && count > 8) ? <View style={{ position: 'absolute', left: -24, top: numY, width: 48, height: num('daySize') + 24, alignItems: 'center', justifyContent: 'center' }}>{mid && p.mark !== 'none' ? <View style={{ position: 'absolute', width: num('daySize') + 21, height: num('daySize') + 21, borderRadius: 60, ...(p.mark === 'fill' ? { backgroundColor: gold } : p.mark === 'ring' ? { borderWidth: 1.6, borderColor: gold } : {}), boxShadow: `0px 0px 16px ${rgba(gold.slice(0, 7), 0.5)}, inset 0px 0px 9px ${rgba(gold.slice(0, 7), 0.28)}` }} /> : null}<T v={p.dayFont === 'ui' ? 'label' : 'heading'} style={{ fontSize: num('daySize'), lineHeight: num('daySize') * 1.3, color: mid && p.mark === 'fill' ? th.onGold : mid ? th.ink : th.ink, opacity: mid ? 1 : 0.86, fontVariant: ['lining-nums'] }}>{p.dayFont === 'arabic' ? arabic(h.day) : h.day}</T></View> : null}
        </View>; })}
      {on('caption') ? <T v="meta" tone="soft" center style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>{phaseName(p.mode === 'real' ? centre.age : 0.5)}</T> : null}
    </> : null}</View>;
}
