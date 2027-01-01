import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams } from 'expo-router';
import { useRouter } from '../src/ui/go';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Text, TextInput, View, useWindowDimensions } from 'react-native';
import { matchSurahs, parseReference, refOf, surahOf } from '../src/data/quran';
import { searchMeaning, searchReady, searchText, tokens, type Hit } from '../src/data/search';
import { translationSync } from '../src/data/translations';
import { F, useTheme, edge } from '../src/design/theme';
import { QuranText } from '../src/reader/QuranText';
import { reciteEngine } from '../src/recite/engine';
import { useLibrary } from '../src/state/library';
import { useSettings } from '../src/state/settings';
import { Page, Row, T, Tabs, Tap, TextLink, styles } from '../src/ui/kit';

export default function Search() {
  const p = useLocalSearchParams<{ q?: string }>(); const th = useTheme(); const router = useRouter(); const [q, setQ] = useState(p.q ?? ''); const slow = useDeferredValue(q); const [mode, setMode] = useState<'words' | 'meaning'>('words'); const { width } = useWindowDimensions(); const pad = edge(width, 1000);
  const past = useLibrary((s) => s.searches); const mine = useSettings((s) => s.translations); const ids = useMemo(() => [...new Set([...mine.filter((x) => x !== 'translit'), 'hilali', 'sahih'])], [mine]);
  const [hits, setHits] = useState<Hit[]>([]); const [busy, setBusy] = useState(false);
  useEffect(() => { const t = slow.trim(); if (t.length < 2) { setHits([]); return; } setBusy(true); let gone = false; const id = setTimeout(async () => { await searchReady().catch(() => {}); if (gone) return; setHits(mode === 'words' ? searchText(t, ids) : searchMeaning(t, 40)); setBusy(false); }, mode === 'words' ? 60 : 180); return () => { gone = true; clearTimeout(id); }; }, [slow, mode, ids]);
  const ref = parseReference(slow); const surahs = /^\d/.test(slow.trim()) ? [] : matchSurahs(slow).slice(0, 3); const shown = ids.find((x) => translationSync(x))!; const words = tokens(slow); const active = slow.trim().length >= 2;
  const keep = () => useLibrary.getState().addSearch(q);
  return (
    <Page back scroll={false} title="Search" header={<View style={{ gap: 4 }}>
      <TextInput autoFocus={!p.q} value={q} onChangeText={setQ} onSubmitEditing={keep} returnKeyType="search" autoCorrect={false} placeholder={mode === 'words' ? 'English, العربية or 2:255' : 'Describe what you are looking for'} placeholderTextColor={th.faint} accessibilityLabel="Search the Quran" style={styles(th).field} />
      <Tabs items={[{ key: 'words', label: 'Words' }, { key: 'meaning', label: 'Meaning' }]} value={mode} onChange={setMode} /></View>}>
      <FlashList data={active ? hits : []} keyExtractor={(h) => String(h.ayah)} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingHorizontal: pad, paddingBottom: 60 }} showsVerticalScrollIndicator={false}
        ListHeaderComponent={active ? <View style={{ paddingTop: 6 }}>
          {ref ? <Row icon="book" title={ref.label} onPress={() => { keep(); router.push(`/read?ayah=${ref.ayah}`); }} /> : null}{surahs.map((s) => <Row key={s.n} icon="book" title={s.name} sub={s.meaning} onPress={() => { keep(); router.push(`/read?ayah=${s.first}`); }} />)}
          <T v="meta" tone="faint" style={{ paddingVertical: 12 }}>{busy ? 'Searching' : hits.length ? (mode === 'words' ? `${hits.length === 200 ? 'First 200' : hits.length} ${hits.length === 1 ? 'ayah' : 'ayahs'}` : 'Closest in meaning first. Found on your device.') : ref || surahs.length ? '' : mode === 'words' ? 'No ayah has these words. Try Meaning.' : 'Nothing close enough. Try describing it another way.'}</T></View>
          : <View style={{ paddingTop: 16 }}>{reciteEngine.available ? <View style={{ marginBottom: 20 }}><Row icon="mic" title="Find it by reciting" sub="Say a few words of any ayah" onPress={() => router.push('/recite?find=1')} last /></View> : null}{past.length ? <><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="heading">Recent</T><TextLink title="Clear" onPress={() => useLibrary.getState().clearSearches()} /></View>{past.map((x, i) => <Row key={x} title={x} onPress={() => setQ(x)} last={i === past.length - 1} />)}</> : <><T tone="soft">{mode === 'words' ? 'Find exact words in the Arabic or the translation. Arabic can be typed without marks.' : 'Search by idea, even when the translation uses other words. It works offline.'}</T>{(mode === 'words' ? ['straight path', 'رحمة', 'al kahf 10'] : ['never despair of mercy', 'being kind to orphans', 'the vastness of the sky']).map((x, i) => <Row key={x} title={x} onPress={() => setQ(x)} last={i === 2} />)}</>}</View>}
        renderItem={({ item }) => { const r = refOf(item.ayah); return (
          <Tap scale={0.99} onPress={() => { keep(); router.push(`/read?ayah=${item.ayah}`); }} onLongPress={() => router.push(`/ayah?i=${item.ayah}`)} accessibilityLabel={`${surahOf(item.ayah).name} ${r.ayah}`} style={{ paddingVertical: 18, borderTopWidth: 1, borderTopColor: th.line }}>
            <T v="meta" tone="gold">{surahOf(item.ayah).name} {r.surah}:{r.ayah}</T><QuranText ayah={item.ayah} size={23} lines={3} mark={false} style={{ marginTop: 4 }} />
            <Marked text={translationSync(shown)![item.ayah]} words={mode === 'words' ? words : []} /></Tap>); }} />
    </Page>
  );
}
function Marked({ text, words }: { text: string; words: string[] }) {
  const th = useTheme(); const st = { fontFamily: F.read, fontSize: 16, lineHeight: 24.5, color: th.soft, marginTop: 8 }; if (!words.length) return <Text style={st}>{text}</Text>;
  const parts = text.split(new RegExp(`(\\b(?:${words.join('|')})\\w*)`, 'gi')); return <Text style={st}>{parts.map((x, i) => (i % 2 ? <Text key={i} style={{ color: th.ink, backgroundColor: th.mark }}>{x}</Text> : x))}</Text>;
}
