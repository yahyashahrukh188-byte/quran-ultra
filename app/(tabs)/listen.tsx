import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from 'expo-router';
import { useRouter } from '../../src/ui/go';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { findReciter as reciterById, loadCatalogue, searchReciters, useCatalogue } from '../../src/audio/catalogue';
import { keyFor, useDownloads } from '../../src/audio/downloads';
import { LIKE, YOURS, liking, rank } from '../../src/audio/liking';
import { likeReciter, pickVoice, playFrom, playList, useListening, usePlayer } from '../../src/audio/player';
import { RECITERS, type Reciter } from '../../src/audio/reciters';
import { SURAHS, matchSurahs, refOf, type Surah } from '../../src/data/quran';
import { Atmosphere } from '../../src/design/Atmosphere';
import { columns, edge, useTheme } from '../../src/design/theme';
import { useSettings } from '../../src/state/settings';
import { Icon } from '../../src/ui/Icon';
import { Button, IconButton, Page, Row, Section, T, Tap, TextLink, drop, pane, styles, tick } from '../../src/ui/kit';
import { Sheet } from '../../src/ui/Sheet';
import { Suggestions } from '../../src/ui/ForYou';
import { SurahMenu } from '../../src/ui/SurahMenu';

const SETS = [{ name: 'Before sleep', line: 'Al-Mulk, as-Sajdah and the last three', s: [67, 32, 112, 113, 114] }, { name: 'Friday', line: 'Al-Kahf, al-Jumuʿah and al-Aʿlā', s: [18, 62, 87] }, { name: 'The thirtieth juz', line: 'All thirty-seven short surahs', s: Array.from({ length: 37 }, (_, i) => 78 + i) }, { name: 'Stories of the prophets', line: 'Yūsuf, Maryam, Ṭā-Hā and al-Anbiyāʾ', s: [12, 19, 20, 21] }];
const tag = (r: Reciter) => (r.style && r.style !== 'Murattal' ? `${r.name}, ${r.style.toLowerCase()}` : r.name);
type Item = { s: Surah } | { r: Reciter };
/** Search, choose a voice, press a surah. Everything else is behind Library. */
export default function Listen() {
  const th = useTheme(); const router = useRouter(); const { width } = useWindowDimensions(); const pad = edge(width); const cols = columns(width); const gap = cols > 1 ? 16 : 0;
  const l = useListening(); const current = useSettings((s) => s.reciter); const voice = reciterById(current); const now = usePlayer((s) => s.surah); const done = useDownloads((s) => s.done); const saved = Object.keys(done).length;
  const [q, setQ] = useState(''); const [menu, setMenu] = useState<number | null>(null); const [library, setLibrary] = useState(false); const [open, setOpen] = useState<string | null>(null); const [making, setMaking] = useState(false); const [name, setName] = useState('');
  const cat = useCatalogue((c) => c.list); useEffect(() => { void loadCatalogue(); }, []); const list = l.playlists.find((p) => p.id === open); const last = l.recent[0];
  // The order is worked out each time the page is opened, so nothing moves under a finger.
  const [voices, setVoices] = useState<Reciter[]>([]); useFocusEffect(useCallback(() => { const s = useListening.getState(); const mine = reciterById(useSettings.getState().reciter); const all = rank([...RECITERS, ...cat], s.liked, s.favourites); const yours = (r: Reciter) => s.favourites.includes(r.id) || liking(s.liked, r.id) >= YOURS; setVoices((yours(mine) ? all : [...all.filter(yours), mine, ...all.filter((r) => !yours(r) && r.id !== mine.id)]).slice(0, 9)); }, [cat]));
  const found = useMemo(() => (q.trim() ? rank(searchReciters(q), useListening.getState().liked, useListening.getState().favourites) : []), [q, cat]); // eslint-disable-line react-hooks/exhaustive-deps
  const data = useMemo<Item[]>(() => { if (!q.trim()) return SURAHS.filter((s) => !voice.surahs || voice.surahs.includes(s.n)).map((s) => ({ s })); const m = /^\d+$/.test(q.trim()) ? SURAHS.filter((s) => String(s.n).startsWith(q.trim())) : matchSurahs(q); return [...m.map((s) => ({ s })), ...found.slice(0, m.length ? 4 : 30).map((r) => ({ r }))]; }, [q, found, voice]);
  useSearchedFor(q, found);
  const start = useCallback((n: number) => { tick(); void playFrom(current, SURAHS[n - 1].first); router.push('/player'); }, [current, router]);
  const choose = (r: Reciter) => { tick(); pickVoice(r.id); if (q) { setQ(''); setVoices((v) => [r, ...v.filter((x) => x.id !== r.id)].slice(0, 9)); } };
  return (
    <View style={{ flex: 1 }}><Page title="Listen" scroll={false} atmosphere={<Atmosphere scene="aurora" height={420} light={[0.2, 0.05]} reach={0.6} density={0.5} pattern={0.7} />} right={<Tap onPress={() => setLibrary(true)} accessibilityLabel="Library. Playlists and offline" style={{ flexDirection: 'row', alignItems: 'center', gap: 7, height: 44 }}><Icon name="queue" size={19} color={th.gold} /><T v="label" tone="gold">Library</T></Tap>}
      header={<View style={{ justifyContent: 'center', paddingTop: 4, paddingBottom: 10 }}><TextInput value={q} onChangeText={setQ} placeholder="Search a surah or a reciter" placeholderTextColor={th.faint} style={[styles(th).field, { paddingLeft: 44 }]} accessibilityLabel="Search a surah or a reciter" autoCorrect={false} returnKeyType="search" /><View style={{ position: 'absolute', left: 14 }} pointerEvents="none"><Icon name="search" size={19} color={th.faint} /></View></View>}>
      <FlashList key={cols} numColumns={cols} data={data} extraData={[current, now, done, voices]} keyExtractor={(i) => ('s' in i ? `s${i.s.n}` : i.r.id)} getItemType={(i) => ('s' in i ? 's' : 'r')} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad - gap, paddingBottom: 200 }}
        ListHeaderComponent={q.trim() ? null : <View style={{ marginHorizontal: gap }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -pad }} contentContainerStyle={{ paddingHorizontal: pad, gap: 9, paddingTop: 4, paddingBottom: 12 }}>
            {voices.map((r) => { const on = r.id === current; return <Tap key={r.id} onPress={() => choose(r)} accessibilityLabel={`Listen to ${tag(r)}`} accessibilityState={{ selected: on }} style={{ height: 42, paddingHorizontal: 17, justifyContent: 'center', ...(on ? drop(th, 21) : pane(th, 21)) }}><T v="label" style={{ color: on ? th.onGold : th.ink }}>{tag(r)}</T></Tap>; })}
            <Tap onPress={() => router.push('/reciters')} accessibilityLabel="All reciters" style={{ height: 42, paddingHorizontal: 17, justifyContent: 'center', ...pane(th, 21) }}><T v="label" tone="gold">All reciters</T></Tap></ScrollView>
          {last && !now ? <Tap onPress={() => { void playFrom(last.reciter, last.ayah); router.push('/player'); }} accessibilityLabel={`Continue ${SURAHS[last.surah - 1].name}`} style={{ ...pane(th), flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, minHeight: 78, marginBottom: 6 }}><Icon name="play" size={20} color={th.gold} /><View style={{ flex: 1, paddingVertical: 10 }}><T v="strong">Continue {SURAHS[last.surah - 1].name}</T><T v="meta" tone="soft" numberOfLines={1}>Ayah {refOf(last.ayah).ayah}, {reciterById(last.reciter).name}</T></View></Tap> : null}<Suggestions pad={pad} /></View>}
        ListEmptyComponent={<T tone="soft" style={{ paddingVertical: 28, marginHorizontal: gap }}>No surah or reciter matches “{q.trim()}”.</T>}
        renderItem={({ item: i }) => <View style={{ paddingHorizontal: gap }}>{'s' in i ? <SurahLine s={i.s} on={now === i.s.n} kept={!!done[keyFor(current, i.s.n)]} onPlay={start} onMore={setMenu} /> : <Tap onPress={() => choose(i.r)} accessibilityLabel={`Listen to ${tag(i.r)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 78, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: th.line }}><Icon name="listen" size={20} color={th.gold} /><View style={{ flex: 1 }}><T v="strong">{i.r.name}</T><T v="meta" tone="soft">Reciter{i.r.style ? `, ${i.r.style.toLowerCase()}` : ''}</T></View>{i.r.id === current ? <Icon name="check" size={18} color={th.gold} /> : null}</Tap>}</View>} />
    </Page>
      <SurahMenu n={menu} reciter={current} onClose={() => setMenu(null)} />
      <Sheet open={library} onClose={() => setLibrary(false)} title="Library">
        <Row icon="download" title="Saved for offline" sub={saved === 1 ? '1 surah' : `${saved} surahs`} onPress={() => { setLibrary(false); router.push('/downloads'); }} last />
        <Section title="Playlists" action={<TextLink title="New" onPress={() => { setLibrary(false); setMaking(true); }} />}>{l.playlists.length ? l.playlists.map((p, i, a) => <Row key={p.id} title={p.name} sub={p.items.length === 1 ? '1 surah' : `${p.items.length} surahs`} onPress={() => { setLibrary(false); setOpen(p.id); }} last={i === a.length - 1} />) : <T tone="soft">Make one, then press the dots beside any surah to add it.</T>}</Section>
        <Section title="Ready to play">{SETS.map((x, i) => <Row key={x.name} icon="play" title={x.name} sub={x.line} right={<View />} last={i === SETS.length - 1} onPress={() => { setLibrary(false); playList(x.s.map((surah) => ({ surah, reciter: current }))); router.push('/player'); }} />)}</Section></Sheet>
      <Sheet open={making} onClose={() => setMaking(false)} title="New playlist"><TextInput autoFocus value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={th.faint} style={styles(th).field} accessibilityLabel="Playlist name" /><Button title="Create playlist" style={{ marginTop: 14 }} disabled={!name.trim()} onPress={() => { const id = l.addPlaylist(name); setName(''); setMaking(false); setOpen(id); }} /></Sheet>
      <Sheet open={!!list} onClose={() => setOpen(null)} title={list?.name ?? ''}>{list?.items.length ? <><Button title="Play all" icon="play" style={{ marginBottom: 8 }} onPress={() => { playList(list.items); setOpen(null); router.push('/player'); }} />{list.items.map((it, n) => <Row key={n} title={SURAHS[it.surah - 1].name} sub={reciterById(it.reciter).name} right={<IconButton name="close" size={16} color={th.faint} label="Remove" onPress={() => l.removeFrom(list.id, n)} />} />)}</> : <T tone="soft">Nothing here yet. In the Listen list, press the dots beside a surah to add it.</T>}<Button kind="danger" title="Delete playlist" style={{ marginTop: 18 }} onPress={() => { if (list) l.removePlaylist(list.id); setOpen(null); }} /></Sheet>
    </View>
  );
}
const SurahLine = memo(function SurahLine({ s, on, kept, onPlay, onMore }: { s: Surah; on: boolean; kept: boolean; onPlay: (n: number) => void; onMore: (n: number) => void }) {
  const th = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 78, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: th.line }}><Tap scale={0.985} onPress={() => onPlay(s.n)} onLongPress={() => onMore(s.n)} accessibilityLabel={`Play ${s.name}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 78 }}>
    <View style={{ width: 38 }}>{on ? <Icon name="listen" size={19} color={th.gold} /> : <T tone="faint" style={{ fontVariant: ['lining-nums', 'tabular-nums'] }}>{s.n}</T>}</View><View style={{ flex: 1 }}><T v="strong" tone={on ? 'gold' : 'ink'}>{s.name}</T><T v="meta" tone="soft" numberOfLines={1}>{s.meaning}{kept ? ', saved' : ''}</T></View><T v="arabic" style={{ fontSize: 23, lineHeight: 50 }}>{s.ar}</T></Tap>
    <IconButton name="more" size={19} color={th.faint} label={`More for ${s.name}`} onPress={() => onMore(s.n)} style={{ marginRight: -12 }} /></View>;
});
/** Looking someone up again and again is a sign of liking them, even when nothing is pressed. */
export function useSearchedFor(q: string, found: Reciter[]) {
  const first = found.length && found.length <= 8 && q.trim().length > 2 ? found[0].id : null;
  useEffect(() => { if (!first) return; const t = setTimeout(() => likeReciter(first, LIKE.searched), 1200); return () => clearTimeout(t); }, [first]);
}
