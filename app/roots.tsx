import { FlashList } from '@shopify/flash-list';
import { useRouter } from '../src/ui/go';
import { useMemo, useState } from 'react';
import { TextInput, View, useWindowDimensions } from 'react-native';
import { foldArabic } from '../src/data/quran';
import { usePack } from '../src/data/usePack';
import { allRoots, rootEntry, spaced } from '../src/data/roots';
import { useTheme, edge } from '../src/design/theme';
import { Page, T, Tap, styles } from '../src/ui/kit';
export default function Roots() {
  const th = useTheme(); const router = useRouter(); const [q, setQ] = useState(''); const { width } = useWindowDimensions(); const pad = edge(width);
  const ready = usePack('roots'); const list = useMemo(() => { const f = foldArabic(q).replace(/ /g, ''); const all = allRoots(); return f ? all.filter((r) => foldArabic(r).startsWith(f)) : [...all].sort((a, b) => rootEntry(b)!.count - rootEntry(a)!.count); }, [q, ready]);
  return <Page back title="Word roots" scroll={false} header={<View style={{ gap: 10, paddingBottom: 6 }}><T tone="soft">Nearly every Arabic word grows from a short root. Follow one to see everywhere it appears.</T><TextInput value={q} onChangeText={setQ} placeholder="Type letters, such as رحم" placeholderTextColor={th.faint} style={[styles(th).field, { textAlign: 'right' }]} accessibilityLabel="Find a root" /></View>}>
    <FlashList data={list} keyExtractor={(r) => r} contentContainerStyle={{ paddingHorizontal: pad, paddingBottom: 50 }} keyboardShouldPersistTaps="handled" ListEmptyComponent={<T tone="soft" style={{ paddingVertical: 24 }}>No root begins with these letters.</T>} renderItem={({ item }) => { const e = rootEntry(item)!; return <Tap onPress={() => router.push(`/root/${encodeURIComponent(item)}`)} accessibilityLabel={`Root ${item}, ${e.count} times`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 66, borderBottomWidth: 1, borderBottomColor: th.line }}><T v="meta" tone="soft" style={{ flex: 1 }}>{e.count === 1 ? 'Once' : `${e.count} times`}, {e.forms.length === 1 ? '1 form' : `${e.forms.length} forms`}</T><T v="arabic" style={{ fontSize: 27, lineHeight: 56 }}>{spaced(item)}</T></Tap>; }} /></Page>;
}
