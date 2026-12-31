import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, View, useWindowDimensions } from 'react-native';
import { deleteSurah, downloadAll, downloadSurah, keyFor, missing, stopAll, useDownloads } from '../../src/audio/downloads';
import { enqueue, play, useListening, usePlayer } from '../../src/audio/player';
import { findReciter as reciterById } from '../../src/audio/catalogue';
import { SURAHS } from '../../src/data/quran';
import { Atmosphere } from '../../src/design/Atmosphere';
import { useTheme, edge, columns } from '../../src/design/theme';
import { useSettings } from '../../src/state/settings';
import { MiniPlayer } from '../../src/ui/MiniPlayer';
import { Button, IconButton, Page, Row, T, Tap, thud } from '../../src/ui/kit';
import { Sheet } from '../../src/ui/Sheet';

export default function ReciterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const r = reciterById(id); const th = useTheme(); const router = useRouter(); const { width } = useWindowDimensions(); const pad = edge(width);
  const cols = columns(width); const gap = cols > 1 ? 16 : 0; const dl = useDownloads(); const lists = useListening((s) => s.playlists); const [menu, setMenu] = useState<number | null>(null); const [all, setAll] = useState(false); const waiting = dl.queue.filter((k) => k.startsWith(`${r.id}/`)).length; const kept = Object.keys(dl.done).filter((k) => k.startsWith(`${r.id}/`)).length; const count = r.surahs?.length ?? 114; const mine = useSettings((s) => s.reciter === r.id); const now = usePlayer((s) => (s.reciter === r.id ? s.surah : null));
  const start = (n: number) => { void play(SURAHS[n - 1].first, { reciter: r.id }); router.push('/player'); };
  return (
    <View style={{ flex: 1 }}><Page back scroll={false} atmosphere={<Atmosphere scene="aurora" veil={0.2} height={460} light={[0.5, 0.18]} reach={0.6} density={0.6} />}>
      <FlatList key={cols} numColumns={cols} data={r.surahs ? SURAHS.filter((x) => r.surahs!.includes(x.n)) : SURAHS} keyExtractor={(s) => String(s.n)} extraData={[dl, now]} contentContainerStyle={{ paddingHorizontal: pad - gap, paddingBottom: 130 }} showsVerticalScrollIndicator={false} initialNumToRender={12}
        ListHeaderComponent={<View style={{ alignItems: 'center', paddingBottom: 26 }}>{r.ar ? <T v="arabic" tone="gold" center style={{ fontSize: 34, lineHeight: 72, textAlign: 'center' }}>{r.ar}</T> : null}<T v="title" center>{r.name}</T><T tone="soft" center style={{ marginTop: 6, maxWidth: 420 }}>{r.about}</T><View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}><Button title="Play from the start" icon="play" onPress={() => start(r.surahs?.[0] ?? 1)} />{mine ? null : <Button kind="quiet" title="Use everywhere" onPress={() => { thud(); useSettings.getState().set({ reciter: r.id }); }} />}</View>
          <Button kind="quiet" icon={kept >= count ? 'check' : 'download'} title={waiting ? `Saving, ${waiting} left. Stop` : kept >= count ? 'All on this device' : kept ? `Save the rest, ${count - kept} surahs` : 'Save for offline'} disabled={kept >= count} style={{ marginTop: 10 }} onPress={() => (waiting ? stopAll() : setAll(true))} /></View>}
        renderItem={({ item: s }) => { const k = keyFor(r.id, s.n); const p = dl.progress[k]; const have = !!dl.done[k]; const err = dl.failed[k]; return (
          <Tap scale={0.985} onPress={() => start(s.n)} onLongPress={() => setMenu(s.n)} accessibilityLabel={`Play ${s.name}`} accessibilityHint="Hold for more" style={{ flex: 1, marginHorizontal: gap, flexDirection: 'row', alignItems: 'center', minHeight: 64, borderBottomWidth: 1, borderBottomColor: th.line }}>
            <T tone="faint" style={{ width: 38, fontVariant: ['lining-nums', 'tabular-nums'] }}>{s.n}</T><View style={{ flex: 1 }}><T v="strong" tone={now === s.n ? 'gold' : 'ink'}>{s.name}</T><T v="meta" tone={err ? 'error' : 'soft'} numberOfLines={2}>{err ?? s.meaning}</T></View>
            {p !== undefined ? <T v="meta" tone="gold" style={{ width: 48, textAlign: 'center' }}>{Math.round(p * 100)}%</T> : <IconButton name={have ? 'check' : 'download'} size={18} color={have ? th.gold : th.faint} label={have ? `${s.name} is on this device` : `Download ${s.name}`} onPress={() => (have ? setMenu(s.n) : void downloadSurah(r.id, s.n))} style={{ marginRight: -10 }} />}
          </Tap>); }} />
    </Page>
      <View style={{ position: 'absolute', bottom: 22, left: 14, right: 14, alignItems: 'center' }} pointerEvents="box-none"><MiniPlayer width={Math.min(width - 28, width >= 760 ? 640 : 460)} /></View>
      <Sheet open={menu !== null} onClose={() => setMenu(null)} title={menu ? SURAHS[menu - 1].name : ''}>{menu ? <>
        <Row icon="play" title="Play" onPress={() => { start(menu); setMenu(null); }} /><Row icon="queue" title="Play after this" onPress={() => { enqueue({ reciter: r.id, surah: menu }); setMenu(null); }} />
        {dl.done[keyFor(r.id, menu)] ? <Row icon="trash" title="Remove from this device" sub={`${(dl.done[keyFor(r.id, menu)] / 1e6).toFixed(1)} MB`} onPress={() => { deleteSurah(r.id, menu); setMenu(null); }} /> : <Row icon="download" title="Save for offline" onPress={() => { void downloadSurah(r.id, menu); setMenu(null); }} />}
        {lists.map((p, i) => <Row key={p.id} icon="plus" title={`Add to ${p.name}`} last={i === lists.length - 1} onPress={() => { useListening.getState().addTo(p.id, { reciter: r.id, surah: menu }); setMenu(null); }} />)}</> : null}</Sheet>
      <Sheet open={all} onClose={() => setAll(false)} title={`Save ${r.name}`}><T tone="soft">{missing(r.id).length} surahs will be saved one after another, so they play without a connection. The whole Quran can take 1 to 3 GB. Use Wi-Fi, and keep the app open. You can stop at any time and go on later.</T><Button title="Save them all" icon="download" style={{ marginTop: 18 }} onPress={() => { setAll(false); thud(); void downloadAll(r.id); }} /><Button kind="quiet" title="Only the short surahs, 78 to 114" style={{ marginTop: 10 }} onPress={() => { setAll(false); thud(); void (async () => { for (let n = 78; n <= 114; n++) if (!r.surahs || r.surahs.includes(n)) await downloadSurah(r.id, n); })(); }} /></Sheet>
    </View>
  );
}
