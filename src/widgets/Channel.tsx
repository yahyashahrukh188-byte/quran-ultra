import { Image, Linking, View } from 'react-native';
import type { Bag } from '../design/look';
import { inStudio } from '../design/live';
import { useTheme } from '../design/theme';
import { since, useChannel } from '../home/useChannel';
import { Icon } from '../ui/Icon';
import { T, Tap } from '../ui/kit';
import { Shell } from './Box';
/** The owner's channel: a stream while it is on, or else the newest upload. It opens in YouTube. */
export function Channel({ p }: { p: Bag }) {
  const th = useTheme(); const c = useChannel(); const live = c?.live; const v = live ?? (p.uploads ? c?.latest : null);
  if (!c || !v) return inStudio ? <Shell><T v="strong">My channel</T><T v="meta" tone="soft" style={{ marginTop: 4 }}>Your stream or newest video appears here.</T></Shell> : null;
  const large = p.look === 'large' || (p.look === 'auto' && !!live); const when = since(v); const ltr = /[a-z]/i.test(v.title); /* Titles mix Arabic and English, so the line goes by whether there is any English. */ const r = Math.min(th.r, 14);
  const face = <View style={{ width: large ? '100%' : 128, aspectRatio: 16 / 9, borderRadius: r, overflow: 'hidden', backgroundColor: th.sunk }}><Image source={{ uri: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` }} accessibilityIgnoresInvertColors resizeMode="cover" style={{ width: '100%', height: '100%' }} /><View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: large ? 56 : 34, height: large ? 56 : 34, borderRadius: 28, backgroundColor: 'rgba(0,0,0,0.62)', alignItems: 'center', justifyContent: 'center' }}><Icon name="play" size={large ? 24 : 15} color="#FFFFFF" /></View></View></View>;
  const words = <View style={large ? { marginTop: 14 } : { flex: 1 }}>{live ? <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#C4161C', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 6 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFFFF' }} /><T v="meta" style={{ color: '#FFFFFF' }}>Live now</T></View> : null}<T v="strong" numberOfLines={2} style={ltr ? { writingDirection: 'ltr', textAlign: 'left' } : { writingDirection: 'rtl', textAlign: 'right' }}>{v.title}</T><T v="meta" tone="soft" numberOfLines={1} style={{ marginTop: 3 }}>{[p.name ? c.name : '', live ? '' : when].filter(Boolean).join(', ') || 'YouTube'}</T></View>;
  return <Shell><Tap scale={0.985} onPress={() => void Linking.openURL(`https://www.youtube.com/watch?v=${v.id}`)} accessibilityLabel={`${live ? 'Live now' : 'Newest video'} on ${c.name}: ${v.title}. Opens YouTube`} style={large ? undefined : { flexDirection: 'row', alignItems: 'center', gap: 14 }}>{face}{words}</Tap></Shell>;
}
