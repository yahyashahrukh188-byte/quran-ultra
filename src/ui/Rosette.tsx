import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { F, useTheme } from '../design/theme';
import { T } from './kit';

const star = (n: number, step: number, r: number, turn = 0) => { let d = ''; for (let i = 0; i < n; i++) { const p = (k: number) => { const a = (2 * Math.PI * k) / n + turn; return `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`; }; d += `M${p(i)}L${p((i + step) % n)}`; } return d; };
const RINGS: [string, number, number][] = [[star(16, 5, 44), 0.42, 0.75], [star(16, 7, 43.4, Math.PI / 16), 0.24, 0.5], [star(8, 3, 35.4), 0.62, 1], [star(16, 1, 44), 0.5, 0.9]];
const GEMS = Array.from({ length: 16 }, (_, i) => { const a = (Math.PI * i) / 8; const x = 47.6 * Math.sin(a), y = -47.6 * Math.cos(a), q = i % 2 ? 0.8 : 1.3; return `M${(x).toFixed(2)} ${(y - q).toFixed(2)}l${q} ${q}l${-q} ${q}l${-q} ${-q}Z`; }).join('');
/** The sixteen-pointed figure from the opening, with the word itself at its heart. */
export const Rosette = memo(function Rosette({ size }: { size: number }) {
  const th = useTheme();
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Svg width={size} height={size} viewBox="-50 -50 100 100" style={{ position: 'absolute' }}>{RINGS.map(([d, w, o], i) => <Path key={i} d={d} stroke={th.gold} strokeWidth={w} strokeOpacity={o} fill="none" />)}<Path d={GEMS} fill={th.goldBright} /><Circle r={16.9} fill={th.bg} stroke={th.gold} strokeWidth={0.7} /><Circle r={15.2} fill="none" stroke={th.gold} strokeWidth={0.25} /></Svg><T v="arabic" allowFontScaling={false} style={{ fontFamily: F.quran, fontSize: size * 0.088, lineHeight: size * 0.18, color: th.goldBright, textAlign: 'center' }}>ٱلۡقُرۡءَان</T></View>;
});
