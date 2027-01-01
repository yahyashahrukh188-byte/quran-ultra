import { useLocalSearchParams } from 'expo-router';
import { useRouter } from '../../src/ui/go';
import { useState } from 'react';
import { View } from 'react-native';
import { keyOf, refOf, surahOf } from '../../src/data/quran';
import { usePack } from '../../src/data/usePack';
import { rootEntry, spaced, unique } from '../../src/data/roots';
import { translationSync } from '../../src/data/translations';
import { useTheme } from '../../src/design/theme';
import { QuranText } from '../../src/reader/QuranText';
import { Button, Empty, Page, T, Tap } from '../../src/ui/kit';
export default function Root() {
  const { root } = useLocalSearchParams<{ root: string }>(); usePack('roots'); const e = rootEntry(root); const th = useTheme(); const router = useRouter(); const [form, setForm] = useState<string | null>(null); const [n, setN] = useState(20);
  if (!e) return <Page back><Empty title="Root not found" line="This word has no root in the corpus." /></Page>;
  const forms = form ? e.forms.filter((f) => f.lemma === form) : e.forms; const all = unique(forms.flatMap((f) => f.hits)); const at = new Map<number, number[]>(); for (const f of forms) for (const h of f.hits) at.set(h.ayah, [...(at.get(h.ayah) ?? []), h.word]);
  return <Page back title="Root" refSpace={40}><T v="arabic" tone="gold" style={{ fontSize: 52, lineHeight: 100, textAlign: 'center' }}>{spaced(e.root)}</T><T tone="soft" center>{e.count} times, in {unique(e.forms.flatMap((f) => f.hits)).length} ayahs</T>
    <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginTop: 22, marginBottom: 12 }}>{e.forms.map((f) => { const on = form === f.lemma; return <Tap key={f.lemma} onPress={() => { setForm(on ? null : f.lemma); setN(20); }} accessibilityState={{ selected: on }} accessibilityLabel={`${f.lemma}, ${f.hits.length} times`} style={{ borderWidth: 1, borderColor: on ? th.gold : th.line, backgroundColor: on ? th.wash : 'transparent', borderRadius: 6, paddingHorizontal: 12, flexDirection: 'row-reverse', alignItems: 'center', gap: 8, minHeight: 46 }}><T v="arabic" style={{ fontSize: 21, lineHeight: 44 }}>{f.lemma}</T><T v="meta" tone="faint">{f.hits.length}</T></Tap>; })}</View>
    {all.slice(0, n).map((a) => { const w = at.get(a)!.filter((x) => x >= 0); return <Tap key={a} scale={0.99} onPress={() => router.push(`/ayah?i=${a}`)} accessibilityLabel={keyOf(a)} style={{ paddingVertical: 16, borderTopWidth: 1, borderTopColor: th.line }}><T v="meta" tone="gold">{surahOf(a).name} {refOf(a).surah}:{refOf(a).ayah}</T><QuranText ayah={a} size={23} mark={false} marked={w} /><T v="read" tone="soft" style={{ fontSize: 15.5, lineHeight: 23, marginTop: 6 }}>{translationSync('hilali')![a]}</T></Tap>; })}
    {all.length > n ? <Button kind="quiet" title={`Show more, ${all.length - n} left`} onPress={() => setN(n + 40)} style={{ marginTop: 10 }} /> : null}<T v="meta" tone="faint" style={{ marginTop: 20 }}>Roots and forms from the Quranic Arabic Corpus, version 0.4.</T></Page>;
}
