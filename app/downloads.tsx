import { useRouter } from '../src/ui/go';
import { View } from 'react-native';
import { deleteSurah, stopAll, useDownloads } from '../src/audio/downloads';
import { play } from '../src/audio/player';
import { findReciter as reciterById } from '../src/audio/catalogue';
import { SURAHS } from '../src/data/quran';
import { useTheme } from '../src/design/theme';
import { Button, Empty, IconButton, Page, Row, T, TextLink } from '../src/ui/kit';
export default function Downloads() {
  const d = useDownloads(); const th = useTheme(); const router = useRouter(); const list = Object.entries(d.done).map(([k, b]) => { const cut = k.lastIndexOf('/'); const r = k.slice(0, cut), s = k.slice(cut + 1); return { r, s: Number(s), b }; }).sort((a, b) => a.r.localeCompare(b.r) || a.s - b.s);
  return <Page back title="Offline" refSpace={40}>{d.queue.length > 1 ? <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}><T tone="soft" style={{ flex: 1 }}>{d.queue.length} surahs still to save</T><TextLink title="Stop" onPress={stopAll} /></View> : null}{Object.entries(d.progress).map(([k, p]) => { const cut = k.lastIndexOf('/'); const r = k.slice(0, cut), s = k.slice(cut + 1); return <Row key={k} title={SURAHS[Number(s) - 1].name} sub={reciterById(r).name} right={<T v="meta" tone="gold">{Math.round(p * 100)}%</T>} />; })}{list.length ? <><T tone="soft" style={{ marginBottom: 8 }}>{(list.reduce((n, x) => n + x.b, 0) / 1e6).toFixed(0)} MB of recitation, ready without a connection.</T>{list.map((x) => <Row key={`${x.r}${x.s}`} icon="play" title={SURAHS[x.s - 1].name} sub={`${reciterById(x.r).name}, ${(x.b / 1e6).toFixed(1)} MB`} onPress={() => { void play(SURAHS[x.s - 1].first, { reciter: x.r }); router.push('/player'); }} right={<IconButton name="trash" size={18} color={th.faint} label="Remove" onPress={() => deleteSurah(x.r, x.s)} />} />)}</> : Object.keys(d.progress).length ? null : <Empty title="Nothing downloaded" line="Save a surah, or a whole reciter, and it plays without a connection." action={<Button title="Browse reciters" onPress={() => router.replace('/listen')} />} />}</Page>;
}
