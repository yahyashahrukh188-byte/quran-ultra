import { memo } from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { SURAHS } from '../data/quran';
import { F, useTheme } from '../design/theme';
import { T, star } from '../ui/kit';

/** The heading band of a surah: a cartouche whose ends are cut from the khatam figure. */
export const SurahBand = memo(function SurahBand({ surah, width, height }: { surah: number; width: number; height: number }) {
  const th = useTheme(); const s = SURAHS[surah - 1]; const h = Math.min(height * 0.82, 46); const y = (height - h) / 2; const c = h / 2; const e = h * 0.92;
  if (th.paper) return <Illuminated surah={surah} width={width} height={height} />;
  const frame = (i: number) => `M${e + i} ${y + i}H${width - e - i}L${width - e - i + c - i} ${y + c}L${width - e - i} ${y + h - i}H${e + i}L${e + i - c + i} ${y + c}Z`;
  const orn = (x: number) => <Path d={star(27)} transform={`translate(${x} ${y + c}) scale(${(h * 0.27) / 38})`} stroke={th.gold} strokeWidth={2.4} fill="none" />;
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="header" accessibilityLabel={`Surah ${s.name}`}>
      <Svg width={width} height={height} style={{ position: 'absolute' }}><Path d={frame(0)} fill={th.wash} stroke={th.gold} strokeWidth={1} strokeOpacity={0.75} /><Path d={frame(3.2)} fill="none" stroke={th.gold} strokeWidth={0.6} strokeOpacity={0.45} />
        <Line x1={0} x2={e - c - 3} y1={y + c} y2={y + c} stroke={th.gold} strokeOpacity={0.4} strokeWidth={0.8} /><Line x1={width - e + c + 3} x2={width} y1={y + c} y2={y + c} stroke={th.gold} strokeOpacity={0.4} strokeWidth={0.8} />{orn(e + c * 0.55)}{orn(width - e - c * 0.55)}</Svg>
      <T v="arabic" allowFontScaling={false} style={{ fontFamily: F.quran, fontSize: h * 0.52, lineHeight: height, textAlign: 'center', includeFontPadding: false }}>{`سُورَةُ ${s.ar}`}</T>
    </View>
  );
});
const GIRIH = star(27);
/** The heading as it is painted in a mushaf: lapis and gold, with a field of eight-pointed stars around the name. */
function Illuminated({ surah, width: w, height }: { surah: number; width: number; height: number }) {
  const s = SURAHS[surah - 1]; const h = Math.min(height * 0.98, 64); const y = (height - h) / 2; const c = y + h / 2; const t = h / 2.6; const n = Math.ceil(w / t) + 1; const half = Math.min(w * 0.27, h * 2.7); const m = w / 2; const r = h * 0.35;
  const plate = (g: number) => `M${m - half + g} ${c}C${m - half + g} ${c - r + g} ${m - half + r + g} ${c - r + g} ${m - half + r * 1.5} ${c - r + g}H${m + half - r * 1.5}C${m + half - r - g} ${c - r + g} ${m + half - g} ${c - r + g} ${m + half - g} ${c}C${m + half - g} ${c + r - g} ${m + half - r - g} ${c + r - g} ${m + half - r * 1.5} ${c + r - g}H${m - half + r * 1.5}C${m - half + r + g} ${c + r - g} ${m - half + g} ${c + r - g} ${m - half + g} ${c}Z`;
  const cells: [number, number][] = []; for (let j = -1; j <= 1; j++) for (let i = 0; i < n; i++) cells.push([m + (i - (n >> 1)) * t, c + j * t]);
  return (
    <View style={{ width: w, height, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="header" accessibilityLabel={`Surah ${s.name}`}>
      <Svg width={w} height={height} style={{ position: 'absolute' }}>
        <Defs><LinearGradient id="leafGold" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#F3D88F" /><Stop offset="0.35" stopColor="#BF8F35" /><Stop offset="0.6" stopColor="#F0D283" /><Stop offset="1" stopColor="#A07020" /></LinearGradient><LinearGradient id="lapis" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#1F4F8C" /><Stop offset="1" stopColor="#12315F" /></LinearGradient><ClipPath id={`band${surah}`}><Rect x={4} y={y + 4} width={w - 8} height={h - 8} rx={2} /></ClipPath></Defs>
        <Rect x={0} y={y} width={w} height={h} rx={5} fill="url(#leafGold)" /><Rect x={2} y={y + 2} width={w - 4} height={h - 4} rx={3.5} fill="#0F2747" /><Rect x={3} y={y + 3} width={w - 6} height={h - 6} rx={3} fill="url(#lapis)" />
        <G clipPath={`url(#band${surah})`}>{cells.map(([x, v], i) => <G key={i} transform={`translate(${x} ${v})`}><Path d={GIRIH} transform={`scale(${t / 80})`} fill="none" stroke="#E2BE68" strokeWidth={2.2 * (24 / t)} /><Path d={`M0 ${-t * 0.075}L${t * 0.075} 0L0 ${t * 0.075}L${-t * 0.075} 0Z`} fill="#E0705C" /><Path d={`M${t / 2} ${t / 2 - t * 0.2}L${t / 2 + t * 0.2} ${t / 2}L${t / 2} ${t / 2 + t * 0.2}L${t / 2 - t * 0.2} ${t / 2}Z`} fill="#1E7F67" stroke="#E2BE68" strokeWidth={0.6} /></G>)}</G>
        <Path d={plate(0)} fill="#FBF3DC" stroke="url(#leafGold)" strokeWidth={2.4} /><Path d={plate(3.4)} fill="none" stroke="#1F4F8C" strokeWidth={0.7} />
      </Svg>
      <T v="arabic" allowFontScaling={false} style={{ fontFamily: F.quran, fontSize: h * 0.4, lineHeight: height, textAlign: 'center', includeFontPadding: false, color: '#16294A' }}>{`سُورَةُ ${s.ar}`}</T>
    </View>
  );
}
