import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import { SURAHS } from '../data/quran';
import { F, useTheme } from '../design/theme';
import { T, star } from '../ui/kit';

/** The heading band of a surah: a cartouche whose ends are cut from the khatam figure. */
export const SurahBand = memo(function SurahBand({ surah, width, height }: { surah: number; width: number; height: number }) {
  const th = useTheme(); const s = SURAHS[surah - 1]; const h = Math.min(height * 0.82, 46); const y = (height - h) / 2; const c = h / 2; const e = h * 0.92;
  const frame = (i: number) => `M${e + i} ${y + i}H${width - e - i}L${width - e - i + c - i} ${y + c}L${width - e - i} ${y + h - i}H${e + i}L${e + i - c + i} ${y + c}Z`;
  const orn = (x: number) => <Path d={star(27)} transform={`translate(${x} ${y + c}) scale(${(h * 0.27) / 38})`} stroke={th.brass} strokeWidth={2.4} fill="none" />;
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="header" accessibilityLabel={`Surah ${s.name}`}>
      <Svg width={width} height={height} style={{ position: 'absolute' }}><Path d={frame(0)} fill={th.wash} stroke={th.brass} strokeWidth={1} strokeOpacity={0.75} /><Path d={frame(3.2)} fill="none" stroke={th.brass} strokeWidth={0.6} strokeOpacity={0.45} />
        <Line x1={0} x2={e - c - 3} y1={y + c} y2={y + c} stroke={th.brass} strokeOpacity={0.4} strokeWidth={0.8} /><Line x1={width - e + c + 3} x2={width} y1={y + c} y2={y + c} stroke={th.brass} strokeOpacity={0.4} strokeWidth={0.8} />{orn(e + c * 0.55)}{orn(width - e - c * 0.55)}</Svg>
      <T v="arabic" allowFontScaling={false} style={{ fontFamily: F.quran, fontSize: h * 0.52, lineHeight: height, textAlign: 'center', includeFontPadding: false }}>{`سُورَةُ ${s.ar}`}</T>
    </View>
  );
});
