import { FlashList } from '@shopify/flash-list';
import { useRouter } from '../../src/ui/go';
import { memo, useMemo, useRef, useState, type ComponentRef } from 'react';
import { TextInput, View, useWindowDimensions } from 'react-native';
import { HIZB, JUZ, SURAHS, keyOf, matchSurahs, pageOf, parseReference, refOf, surahOf, type Surah } from '../../src/data/quran';
import { useTheme, edge, columns } from '../../src/design/theme';
import { useLibrary } from '../../src/state/library';
import { fly } from '../../src/ui/Flight';
import { Icon } from '../../src/ui/Icon';
import { Page, T, Tabs, Tap, TextLink, styles } from '../../src/ui/kit';

type Tab = 'surah' | 'juz' | 'hizb' | 'page';
type Item = { s: Surah } | { n: number; ayah: number; kind: 'Juz' | 'Hizb' | 'Page' } | { ref: { ayah: number; label: string } };
export default function Quran() {
  const th = useTheme(); const router = useRouter(); const [tab, setTab] = useState<Tab>('surah'); const [q, setQ] = useState(''); const { width } = useWindowDimensions(); const pad = edge(width); const n = columns(width); const gap = n > 1 ? 16 : 0; const read = useLibrary((s) => s.readPages);
  const data = useMemo<Item[]>(() => {
    if (q.trim()) { const r = parseReference(q); return [...(r ? [{ ref: r }] : []), ...(/^\d/.test(q.trim()) ? [] : matchSurahs(q).map((s) => ({ s })))]; }
    if (tab === 'surah') return SURAHS.map((s) => ({ s })); if (tab === 'page') return Array.from({ length: 604 }, (_, i) => ({ n: i + 1, ayah: -1, kind: 'Page' as const }));
    return (tab === 'juz' ? JUZ : HIZB).map((ayah, i) => ({ n: i + 1, ayah, kind: tab === 'juz' ? ('Juz' as const) : ('Hizb' as const) }));
  }, [q, tab]);
  return (
    <Page title="Quran" scroll={false} right={<Tap onPress={() => router.push('/saved')} accessibilityLabel="Bookmarks and notes" style={{ flexDirection: 'row', alignItems: 'center', gap: 7, height: 44 }}><Icon name="bookmark" size={19} color={th.gold} /><T v="label" tone="gold">Bookmarks</T></Tap>} header={<View style={{ gap: 6, paddingTop: 4 }}>
      <View style={{ justifyContent: 'center' }}><TextInput value={q} onChangeText={setQ} placeholder="Surah, 2:255, page 50, juz 3" placeholderTextColor={th.faint} style={[styles(th).field, { paddingLeft: 44 }]} accessibilityLabel="Find a surah or reference" autoCorrect={false} returnKeyType="go" onSubmitEditing={() => { const r = parseReference(q); const s = matchSurahs(q)[0]; if (r) router.push(`/read?ayah=${r.ayah}`); else if (s) router.push(`/read?ayah=${s.first}`); }} /><View style={{ position: 'absolute', left: 14 }} pointerEvents="none"><Icon name="search" size={19} color={th.faint} /></View></View>
      {q.trim() ? null : <Tabs items={[{ key: 'surah', label: 'Surahs' }, { key: 'juz', label: 'Juz' }, { key: 'hizb', label: 'Hizb' }, { key: 'page', label: 'Pages' }]} value={tab} onChange={setTab} />}</View>}>
      <FlashList key={`${tab}${n}`} numColumns={n} data={data} keyExtractor={(it) => ('s' in it ? `s${it.s.n}` : 'ref' in it ? 'ref' : `${it.kind}${it.n}`)} contentContainerStyle={{ paddingHorizontal: pad - gap, paddingBottom: 190, paddingTop: 4 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        ListEmptyComponent={<View style={{ paddingVertical: 40, gap: 10 }}><T tone="soft">No surah matches “{q.trim()}”.</T><TextLink title="Search the text of the Quran instead" onPress={() => router.push(`/search?q=${encodeURIComponent(q.trim())}`)} /></View>}
        renderItem={({ item }) => <View style={{ paddingHorizontal: gap }}>{'s' in item ? <SurahRow s={item.s} read={read} /> : 'ref' in item ? <Line title={item.ref.label} sub={`Go to ${keyOf(item.ref.ayah)}`} onPress={() => router.push(`/read?ayah=${item.ref.ayah}`)} /> : <PlaceRow kind={item.kind} n={item.n} ayah={item.ayah} />}</View>} />
    </Page>
  );
}
function Line({ title, sub, onPress }: { title: string; sub: string; onPress: () => void }) { const th = useTheme(); return <Tap onPress={onPress} accessibilityLabel={`${title}. ${sub}`} style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: th.line, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T v="strong">{title}</T><T v="meta" tone="soft">{sub}</T></View><Icon name="forward" size={16} color={th.faint} /></Tap>; }
import { firstAyahOfPage, AYAHS } from '../../src/data/quran';
function PlaceRow({ kind, n, ayah }: { kind: string; n: number; ayah: number }) {
  const th = useTheme(); const router = useRouter(); const i = ayah < 0 ? firstAyahOfPage(n) : ayah; const s = surahOf(i);
  return <Tap onPress={() => router.push(`/read?ayah=${i}`)} accessibilityLabel={`${kind} ${n}, begins at ${s.name} ${refOf(i).ayah}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 84, borderBottomWidth: 1, borderBottomColor: th.line }}><View style={{ width: 112 }}><T v="strong">{kind} {n}</T><T v="meta" tone="soft" numberOfLines={1}>{s.name} {refOf(i).surah}:{refOf(i).ayah}</T></View><T v="arabic" numberOfLines={1} style={{ flex: 1, fontSize: 21, lineHeight: 44 }}>{AYAHS[i].split(' ').slice(0, 5).join(' ')}</T></Tap>;
}
const SurahRow = memo(function SurahRow({ s, read }: { s: Surah; read: Record<number, unknown> }) {
  const th = useTheme(); const router = useRouter(); const ref = useRef<ComponentRef<typeof View>>(null); const a = pageOf(s.first), b = pageOf(s.first + s.count - 1); let n = 0; for (let p = a; p <= b; p++) if (read[p]) n++;
  return (
    <Tap onPress={() => fly(ref, s.ar, { size: 26, toY: 120, toSize: 44 }, () => router.push(`/read?ayah=${s.first}`))} accessibilityLabel={`Surah ${s.n}, ${s.name}, ${s.meaning}, ${s.count} ayahs`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 84, borderBottomWidth: 1, borderBottomColor: th.line }}>
      <T tone="faint" style={{ width: 38, fontVariant: ['lining-nums', 'tabular-nums'] }}>{s.n}</T>
      <View style={{ flex: 1 }}><T v="strong">{s.name}</T><T v="meta" tone="soft" numberOfLines={1}>{s.meaning}, {s.count} ayahs</T></View>
      <View ref={ref} collapsable={false}><T v="arabic" style={{ fontSize: 26, lineHeight: 56 }}>{s.ar}</T></View>
      {n ? <View style={{ position: 'absolute', left: 0, bottom: -1, height: 1, width: `${(n / (b - a + 1)) * 100}%`, backgroundColor: th.gold }} /> : null}
    </Tap>);
});
