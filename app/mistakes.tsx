import { useRouter } from '../src/ui/go';
import { useMemo } from 'react';
import { Platform, Text, View } from 'react-native';
import { similar } from '../src/data/similar';
import { ayahMark, refOf, surahOf, wordsOf } from '../src/data/quran';
import { F, useTheme } from '../src/design/theme';
import { SETTLED, byAyah, mistakes, type Mistake } from '../src/hifz/mistakes';
import { useScript } from '../src/reader/glyphs';
import { useAir } from '../src/reader/spacing';
import { useHifz } from '../src/state/hifz';
import { useSettings } from '../src/state/settings';
import { Button, Empty, Page, T, TextLink } from '../src/ui/kit';
import { spanName } from './(tabs)/hifz';

/** Every word missed before and not yet settled, kept until it has been said right three times. */
export default function Mistakes() {
  const th = useTheme(); const router = useRouter(); const takes = useHifz((s) => s.takes); const list = useMemo(() => byAyah(mistakes(takes)), [takes]); const words = list.reduce((n, x) => n + x.words.length, 0); const teach = (a: number) => { const s = surahOf(a); router.push(`/learn?from=${a > s.first ? a - 1 : a}&to=${a}`); };
  return <Page back title="Your mistakes" refSpace={40}>{!list.length ? <Empty title="Nothing to fix" line="Words you miss while reciting are kept here until you have said them right three times." action={<Button title="Recite" icon="mic" onPress={() => router.push('/recite')} />} />
    : <><T v="display" style={{ marginTop: 10 }}>{words === 1 ? 'One word' : `${words} words`}</T><T tone="soft" style={{ marginTop: 8 }}>{`Hardest first. Say a word right ${SETTLED} times and it leaves this list.`}</T><Button title="Practise the hardest" icon="mic" style={{ alignSelf: 'flex-start', marginTop: 18, marginBottom: 8 }} onPress={() => teach(list[0].ayah)} />
      {list.slice(0, 60).map((x) => { const mix = similar(x.ayah, 1)[0]; return <View key={x.ayah} style={{ paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: th.line }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}><T v="strong" style={{ flex: 1 }}>{spanName(x.ayah, x.ayah)}</T><T v="meta" tone="soft">{`${x.times === 1 ? 'Once' : x.times === 2 ? 'Twice' : `${x.times} times`}, ${new Date(x.last).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`}</T></View>
        <Missed ayah={x.ayah} words={x.words} />{mix ? <T v="meta" tone="faint" style={{ marginTop: 6 }}>{`Easy to mix up with ${spanName(mix.ayah, mix.ayah)}`}</T> : null}<View style={{ flexDirection: 'row', gap: 26, marginTop: 14 }}><TextLink title="Practise" onPress={() => teach(x.ayah)} /><TextLink title="Recite it" onPress={() => router.push(`/recite?from=${x.ayah}&to=${x.ayah}`)} />{mix ? <TextLink title="Compare" onPress={() => router.push(`/ayah?i=${x.ayah}&tab=similar`)} /> : null}</View></View>; })}</>}</Page>;
}
/** The ayah with its missed words marked. Each time one is said right its mark fades a little. */
function Missed({ ayah, words }: { ayah: number; words: Mistake[] }) {
  const th = useTheme(); const air = useAir(); const size = useSettings((s) => s.arabicSize) * 0.86; const g = useScript(ayah, false); const bad = new Map(words.map((w) => [w.word, w])); const all = wordsOf(ayah); const at = words.map((w) => w.word); const from = all.length > 30 ? Math.max(0, Math.min(...at) - 8) : 0; const to = all.length > 30 ? Math.min(all.length, Math.max(...at) + 9) : all.length;
  return <Text accessibilityLanguage="ar" style={{ textAlign: 'right', writingDirection: 'rtl', marginTop: 8, fontFamily: F.quran, fontSize: g ? size * g.scale : size, lineHeight: size * air.line, color: th.quran, ...g?.st(), ...(Platform.OS === 'web' ? { wordSpacing: `${size * air.word}px` } : {}) } as object}>{from ? '… ' : ''}{all.slice(from, to).map((w, i) => { const m = bad.get(from + i) ?? (g?.t(from + i + 1) === '' ? bad.get(from + i + 1) : undefined); return <Text key={i} style={m ? { color: th.dark ? '#FF7A6B' : '#C4271A', backgroundColor: `rgba(226,60,48,${0.22 - m.since * 0.07})` } : undefined}>{g ? g.t(from + i) : w}{i < to - from - 1 ? ' ' : ''}</Text>; })}{to < all.length ? ' …' : <Text style={{ color: th.gold }}>{g ? `\u00a0${g.end}` : `\u00a0${ayahMark(refOf(ayah).ayah)}`}</Text>}</Text>;
}
