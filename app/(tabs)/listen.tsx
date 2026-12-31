import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, TextInput, View, StyleSheet } from 'react-native';
import { play, playList, useListening } from '../../src/audio/player';
import { RECITERS, type Reciter } from '../../src/audio/reciters';
import { findReciter as reciterById, loadCatalogue, useCatalogue } from '../../src/audio/catalogue';
import { useDownloads } from '../../src/audio/downloads';
import { SURAHS, refOf } from '../../src/data/quran';
import { Atmosphere } from '../../src/design/Atmosphere';
import { useTheme } from '../../src/design/theme';
import { useSettings } from '../../src/state/settings';
import { Button, IconButton, Page, Row, Section, T, Tap, TextLink, styles, tick, pane, Columns } from '../../src/ui/kit';
import { Sheet } from '../../src/ui/Sheet';

const SETS = [{ name: 'Before sleep', line: 'Al-Mulk, as-Sajdah and the last three', s: [67, 32, 112, 113, 114] }, { name: 'Friday', line: 'Al-Kahf, al-Jumuʿah and al-Aʿlā', s: [18, 62, 87] }, { name: 'The thirtieth juz', line: 'All thirty-seven short surahs', s: Array.from({ length: 37 }, (_, i) => 78 + i) }, { name: 'Stories of the prophets', line: 'Yūsuf, Maryam, Ṭā-Hā and al-Anbiyāʾ', s: [12, 19, 20, 21] }];
export default function Listen() {
  const th = useTheme(); const router = useRouter(); const l = useListening(); const current = useSettings((s) => s.reciter); const saved = Object.keys(useDownloads((s) => s.done)).length; const [open, setOpen] = useState<string | null>(null); const [making, setMaking] = useState(false); const [name, setName] = useState('');
  const cat = useCatalogue((c) => c.list); useEffect(() => { void loadCatalogue(); }, []); const favs = l.favourites.map(reciterById); const list = l.playlists.find((p) => p.id === open);
  return (
    <View style={{ flex: 1 }}><Page title="Listen" atmosphere={<Atmosphere scene="aurora" height={420} light={[0.2, 0.05]} reach={0.6} density={0.5} pattern={0.7} />} refSpace={180}>
      {l.recent.length ? <Section slab title="Continue" style={{ marginTop: 18 }}>{l.recent.slice(0, 3).map((r, i, a) => <Row key={`${r.surah}`} title={`${SURAHS[r.surah - 1].name}, ayah ${refOf(r.ayah).ayah}`} sub={reciterById(r.reciter).name} icon="play" right={<View />} last={i === a.length - 1} onPress={() => { void play(r.ayah, { reciter: r.reciter }); router.push('/player'); }} />)}</Section> : <T tone="soft" style={{ marginTop: 6 }}>Choose a voice and it starts at once. Nothing needs downloading.</T>}
      {favs.length ? <Section slab title="Your reciters">{favs.map((r) => <ReciterRow key={r.id} r={r} on={r.id === current} />)}</Section> : null}
      <Section title="Put together for you"><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -22 }} contentContainerStyle={{ paddingHorizontal: 22, gap: 12, paddingTop: 8, paddingBottom: 6 }}>{SETS.map((x) => <Tap key={x.name} style={{ width: 184, ...pane(th), padding: 16, gap: 5, minHeight: 112 }} accessibilityLabel={`${x.name}. ${x.line}`} onPress={() => { playList(x.s.map((surah) => ({ surah, reciter: current }))); router.push('/player'); }}><T v="heading">{x.name}</T><T v="meta" tone="soft">{x.line}</T></Tap>)}</ScrollView></Section>
      <Columns weights={[1, 3]}>
      <Section slab title="Playlists" action={<TextLink title="New" onPress={() => setMaking(true)} />}>{l.playlists.length ? l.playlists.map((p, i, a) => <Row key={p.id} title={p.name} sub={p.items.length === 1 ? '1 surah' : `${p.items.length} surahs`} onPress={() => setOpen(p.id)} last={i === a.length - 1} />) : <T tone="soft" style={{ paddingVertical: 14 }}>Make one, then add surahs to it from any reciter.</T>}<Row icon="download" title="Offline" sub={saved === 1 ? '1 surah' : `${saved} surahs`} onPress={() => router.push('/downloads')} last /></Section>
      <Section slab title="Reciters" action={<TextLink title="See all" onPress={() => router.push('/reciters')} />}>{RECITERS.slice(0, 10).map((r) => <ReciterRow key={r.id} r={r} on={r.id === current} />)}</Section>
      </Columns>
      <Button kind="quiet" icon="search" title={`Browse all ${RECITERS.length + cat.length} recitations`} style={{ marginTop: 16 }} onPress={() => router.push('/reciters')} />
    </Page>
      <Sheet open={making} onClose={() => setMaking(false)} title="New playlist"><TextInput autoFocus value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={th.faint} style={styles(th).field} accessibilityLabel="Playlist name" /><Button title="Create playlist" style={{ marginTop: 14 }} disabled={!name.trim()} onPress={() => { const id = l.addPlaylist(name); setName(''); setMaking(false); setOpen(id); }} /></Sheet>
      <Sheet open={!!list} onClose={() => setOpen(null)} title={list?.name ?? ''}>{list?.items.length ? <><Button title="Play all" icon="play" style={{ marginBottom: 8 }} onPress={() => { playList(list.items); setOpen(null); router.push('/player'); }} />{list.items.map((it, n) => <Row key={n} title={SURAHS[it.surah - 1].name} sub={reciterById(it.reciter).name} right={<IconButton name="close" size={16} color={th.faint} label="Remove" onPress={() => l.removeFrom(list.id, n)} />} />)}</> : <T tone="soft">Nothing here yet. Open a reciter, then hold a surah to add it.</T>}<Button kind="danger" title="Delete playlist" style={{ marginTop: 18 }} onPress={() => { if (list) l.removePlaylist(list.id); setOpen(null); }} /></Sheet>
    </View>
  );
}
export function ReciterRow({ r, on }: { r: Reciter; on: boolean }) {
  const th = useTheme(); const router = useRouter(); const fav = useListening((s) => s.favourites.includes(r.id));
  return <Tap onPress={() => { tick(); router.push(`/reciter/${encodeURIComponent(r.id)}`); }} accessibilityLabel={`${r.name}, ${r.style}`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 72, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: th.line, gap: 10 }}><View style={{ flex: 1 }}><T v="strong" tone={on ? 'gold' : 'ink'}>{r.name}</T><T v="meta" tone="soft">{r.style}</T></View><T v="arabic" tone="soft" numberOfLines={1} style={{ fontSize: 16, lineHeight: 40, maxWidth: 128 }}>{r.ar}</T><IconButton name="star" size={19} filled={fav} color={fav ? th.gold : th.faint} label={fav ? 'Remove from your reciters' : 'Add to your reciters'} onPress={() => useListening.getState().toggleFavourite(r.id)} style={{ marginRight: -12 }} /></Tap>;
}
