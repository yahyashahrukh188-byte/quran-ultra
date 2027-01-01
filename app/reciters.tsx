import { FlashList } from '@shopify/flash-list';
import { useRouter } from '../src/ui/go';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, TextInput, View, useWindowDimensions } from 'react-native';
import { loadCatalogue, searchReciters, useCatalogue } from '../src/audio/catalogue';
import { pickVoice, useListening } from '../src/audio/player';
import { YOURS, liking, rank } from '../src/audio/liking';
import { useSearchedFor } from './(tabs)/listen';
import { RECITERS, type Reciter } from '../src/audio/reciters';
import { SURAHS } from '../src/data/quran';
import { useTheme, edge, columns } from '../src/design/theme';
import { useSettings } from '../src/state/settings';
import { Icon } from '../src/ui/Icon';
import { Button, IconButton, Page, T, Tabs, Tap, styles, thud } from '../src/ui/kit';

type Tab = 'all' | 'mine' | 'Mujawwad' | 'Teaching';
export default function Reciters() {
  const th = useTheme(); const router = useRouter(); const { width } = useWindowDimensions(); const pad = edge(width); const n = columns(width); const gap = n > 1 ? 16 : 0; const [q, setQ] = useState(''); const [tab, setTab] = useState<Tab>('all'); const cat = useCatalogue(); const mine = useSettings((s) => s.reciter); const favs = useListening((s) => s.favourites);
  useEffect(() => { void loadCatalogue(); }, []); const total = RECITERS.length + cat.list.length;
  const list = useMemo(() => rank(searchReciters(q), useListening.getState().liked, favs).filter((r) => (tab === 'all' ? true : tab === 'mine' ? favs.includes(r.id) : r.style === tab)), [q, tab, favs, cat.list]);  // eslint-disable-line react-hooks/exhaustive-deps
  const found = useMemo(() => (q.trim() ? list : []), [q, list]); useSearchedFor(q, found); const liked = useListening((s) => s.liked);
  return (
    <Page back title="Reciters" scroll={false} header={<View style={{ gap: 4 }}><TextInput value={q} onChangeText={setQ} placeholder={`Search ${total} recitations`} placeholderTextColor={th.faint} autoCorrect={false} style={styles(th).field} accessibilityLabel="Search reciters" /><Tabs items={[{ key: 'all', label: 'All' }, { key: 'mine', label: 'Favourites' }, { key: 'Mujawwad', label: 'Mujawwad' }, { key: 'Teaching', label: 'Teaching' }]} value={tab} onChange={setTab} /></View>}>
      <FlashList key={n} numColumns={n} data={list} extraData={[mine, favs]} keyExtractor={(r) => r.id} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad - gap, paddingBottom: 60 }}
        ListEmptyComponent={<T tone="soft" style={{ paddingVertical: 28 }}>{tab === 'mine' ? 'Touch the star beside a reciter to keep them here.' : `No reciter matches “${q.trim()}”.`}</T>}
        ListFooterComponent={cat.state === 'loading' ? <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 24 }}><ActivityIndicator color={th.gold} /><T tone="soft">Finding more reciters</T></View> : cat.state === 'failed' ? <View style={{ gap: 12, paddingVertical: 24, alignItems: 'flex-start' }}><T tone="soft">{cat.error}</T><Button kind="quiet" title="Try again" onPress={() => void loadCatalogue()} /></View> : <T v="meta" tone="faint" style={{ paddingVertical: 24 }}>All of them recite the reading of Ḥafṣ, to match the text here. From Quran.com, EveryAyah and MP3Quran.</T>}
        renderItem={({ item }) => <View style={{ paddingHorizontal: gap }}><Voice r={item} on={item.id === mine} fav={favs.includes(item.id)} yours={liking(liked, item.id) >= YOURS} onPick={() => { thud(); pickVoice(item.id); if (router.canGoBack()) router.back(); }} onOpen={() => router.push(`/reciter/${encodeURIComponent(item.id)}`)} /></View>} />
    </Page>
  );
}
function Voice({ r, on, fav, yours, onPick, onOpen }: { r: Reciter; on: boolean; fav: boolean; yours: boolean; onPick: () => void; onOpen: () => void }) {
  const th = useTheme(); const part = r.surahs ? `, ${r.surahs.length} of ${SURAHS.length} surahs` : ''; const follows = r.whole || r.mq ? ', follows each word' : r.timed ? ', follows each word' : ', follows each ayah';
  return <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: th.line, minHeight: 80 }}><Tap onPress={onPick} accessibilityLabel={`Use ${r.name}, ${r.style}`} accessibilityState={{ selected: on }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}><View style={{ flex: 1 }}><T v="strong" tone={on ? 'gold' : 'ink'}>{r.name}</T><T v="meta" tone="soft">{yours ? <T v="meta" tone="gold">One of yours. </T> : null}{r.style}{part}{follows}</T></View>{on ? <Icon name="check" size={18} color={th.gold} /> : null}</Tap><IconButton name="star" size={18} filled={fav} color={fav ? th.gold : th.faint} label={fav ? 'Remove from favourites' : 'Add to favourites'} onPress={() => useListening.getState().toggleFavourite(r.id)} /><IconButton name="forward" size={15} color={th.faint} label={`See the surahs of ${r.name}`} onPress={onOpen} style={{ marginRight: -14, marginLeft: -8 }} /></View>;
}
