import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { SURAHS, matchSurahs } from '../data/quran';
import { F, useTheme } from '../design/theme';
import { T, Tap, styles } from '../ui/kit';
import { Sheet } from '../ui/Sheet';

export function SurahPicker({ open, onClose, current, onPick }: { open: boolean; onClose: () => void; current: number; onPick: (first: number) => void }) {
  const th = useTheme(); const [q, setQ] = useState(''); const list = useMemo(() => (q.trim() ? matchSurahs(q) : SURAHS), [q]);
  return (
    <Sheet open={open} onClose={onClose} title="Go to a surah" tall>
      <TextInput value={q} onChangeText={setQ} placeholder="Name or number" placeholderTextColor={th.faint} accessibilityLabel="Find a surah" style={[styles(th).field, { marginBottom: 10 }]} />
      {list.map((s) => <Tap key={s.n} onPress={() => { setQ(''); onClose(); onPick(s.first); }} accessibilityLabel={`${s.name}, ${s.count} ayahs`} accessibilityState={{ selected: s.n === current }} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 62, gap: 14, paddingHorizontal: 10, marginHorizontal: -10, borderRadius: 10, backgroundColor: s.n === current ? th.wash : undefined }}>
        <T v="label" tone={s.n === current ? 'gold' : 'faint'} style={{ width: 30, fontVariant: ['lining-nums', 'tabular-nums'] }}>{s.n}</T><View style={{ flex: 1 }}><T v="strong">{s.name}</T><T v="meta" tone="soft">{s.meaning}</T></View>
        <T v="arabic" style={{ fontFamily: F.quran, fontSize: 23, lineHeight: 44 }}>{s.ar}</T></Tap>)}
      {!list.length ? <T tone="soft" style={{ paddingVertical: 20 }}>No surah matches that.</T> : null}
    </Sheet>
  );
}
