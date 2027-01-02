import { useLocalSearchParams } from 'expo-router';
import { useRouter } from '../src/ui/go';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Share, Text, View } from 'react-native';
import { play } from '../src/audio/player';
import { RECITERS } from '../src/audio/reciters';
import { AYAHS, indexOfKey, keyOf, refOf, surahOf, wordsOf } from '../src/data/quran';
import { similar } from '../src/data/similar';
import { TAFSIRS, chapterWords, tafsir, type Gloss, type Passage } from '../src/data/quranCom';
import { usePack } from '../src/data/usePack';
import { rootEntry, inline, rootOf } from '../src/data/roots';
import { relatedAyahs, searchReady } from '../src/data/search';
import { RULES, tajweedColour, tajweedSpans } from '../src/data/tajweed';
import { CATALOG, footnote, loadTranslation, translationSync } from '../src/data/translations';
import { F, useTheme } from '../src/design/theme';
import { BookmarkButton, shareText } from '../src/reader/AyahSheet';
import { useScript } from '../src/reader/glyphs';
import { QuranText, TajweedWord, wordSlices } from '../src/reader/QuranText';
import { plainTranslit } from '../src/reader/StudyList';
import { useSettings } from '../src/state/settings';
import { Button, Choice, IconButton, Page, Row, T, Tabs, Tap, TextLink } from '../src/ui/kit';

type Tab = 'tafsir' | 'words' | 'translations' | 'tajweed' | 'reciters' | 'similar' | 'related';
export default function Ayah() {
  const q = useLocalSearchParams<{ i?: string; key?: string; tab?: Tab }>(); const router = useRouter(); const i = q.key ? indexOfKey(q.key) ?? 0 : Math.max(0, Math.min(6235, Number(q.i) || 0)); const s = surahOf(i); const r = refOf(i); const [tab, setTab] = useState<Tab>(q.tab ?? 'tafsir'); const go = (n: number) => router.replace(`/ayah?i=${n}&tab=${tab}`);
  return (
    <Page back title={`${s.name} ${r.surah}:${r.ayah}`} refSpace={40} right={<View style={{ flexDirection: 'row', marginRight: -10 }}><BookmarkButton ayah={i} size={21} /><IconButton name="share" size={20} label="Share" onPress={() => { Share.share({ message: shareText(i) }).catch(() => {}); }} /></View>}>
      <QuranText ayah={i} size={29} tajweed={tab === 'tajweed' || undefined} style={{ marginTop: 6 }} />
      <View style={{ flexDirection: 'row', gap: 22, marginTop: 14, marginBottom: 16, alignItems: 'center' }}><TextLink title="Listen" onPress={() => void play(i, { from: i, to: i })} /><TextLink title="Open in the mushaf" onPress={() => router.push(`/read?ayah=${i}`)} /><View style={{ flex: 1 }} /><IconButton name="back" size={18} label="Previous ayah" disabled={i === 0} onPress={() => go(i - 1)} /><IconButton name="forward" size={18} label="Next ayah" disabled={i === 6235} onPress={() => go(i + 1)} style={{ marginRight: -12, marginLeft: -14 }} /></View>
      <Tabs items={[{ key: 'tafsir', label: 'Tafsir' }, { key: 'words', label: 'Words' }, { key: 'translations', label: 'Translations' }, { key: 'tajweed', label: 'Tajweed' }, { key: 'reciters', label: 'Compare reciters' }, { key: 'similar', label: 'Similar' }, { key: 'related', label: 'Related' }]} value={tab} onChange={setTab} />
      <View style={{ paddingTop: 18 }}>{tab === 'tafsir' ? <Tafsir i={i} /> : tab === 'words' ? <Words i={i} /> : tab === 'translations' ? <Compare i={i} /> : tab === 'tajweed' ? <Tajweed i={i} /> : tab === 'reciters' ? <Reciters i={i} /> : tab === 'similar' ? <Alike i={i} /> : <Related i={i} />}</View>
    </Page>
  );
}
function Wait({ error, retry }: { error: string; retry: () => void }) { const th = useTheme(); return error ? <View style={{ gap: 14, alignItems: 'flex-start' }}><T tone="error">{error}</T><Button kind="quiet" title="Try again" onPress={retry} /></View> : <ActivityIndicator color={th.gold} style={{ marginVertical: 30 }} />; }
function useLoad<X>(load: () => Promise<X>, key: string): [X | null, string, () => void] {
  const [d, setD] = useState<{ k: string; v: X } | null>(null); const [e, setE] = useState(''); const [n, setN] = useState(0);
  useEffect(() => { let on = true; setE(''); load().then((v) => on && setD({ k: key, v })).catch((x: Error) => on && setE(x.message)); return () => { on = false; }; }, [key, n]);  // eslint-disable-line react-hooks/exhaustive-deps
  return [d?.k === key ? d.v : null, e, () => setN(n + 1)];
}
function Tafsir({ i }: { i: number }) {
  const id = useSettings((s) => s.tafsir); const set = useSettings((s) => s.set); const src = TAFSIRS.find((t) => t.id === id) ?? TAFSIRS[0]; const [p, e, retry] = useLoad<Passage>(() => tafsir(src.id, keyOf(i)), `${src.id}-${i}`); const ar = src.language === 'Arabic';
  return <View><Choice items={TAFSIRS.map((t) => ({ key: t.id, label: t.name }))} value={src.id} onChange={(tafsirId) => set({ tafsir: tafsirId })} />
    <View style={{ marginTop: 20, gap: 14 }}>{!p ? <Wait error={e} retry={retry} /> : !p.blocks.length ? <T tone="soft">This commentary treats the ayah together with those around it, and has no separate entry here. Try another source.</T> : <>
      {p.covers.length > 1 ? <T v="meta" tone="faint">On ayahs {p.covers[0]} to {p.covers[p.covers.length - 1]}</T> : null}
      {p.blocks.map((b, n) => { const arabic = /^[^A-Za-z]*[\u0600-\u06ff]/.test(b.text) && !/[A-Za-z]{3}/.test(b.text); return <T key={n} v={b.kind === 'h' ? 'heading' : 'read'} selectable style={[b.kind === 'h' && { marginTop: 10 }, arabic && { textAlign: 'right', writingDirection: 'rtl', fontSize: b.kind === 'h' ? 20 : 19, lineHeight: 36, fontFamily: undefined }]}>{b.text}</T>; })}
      <T v="meta" tone="faint" style={{ marginTop: 12 }}>{src.name}, {src.author}. From Quran.com. {ar ? '' : 'Commentary by scholars, not the words of the Quran.'}</T></>}</View></View>;
}
function Words({ i }: { i: number }) {
  const router = useRouter(); const s = surahOf(i); const th = useTheme(); const [g, e, retry] = useLoad<(Gloss[] | null)[]>(() => chapterWords(s.n), `w${s.n}`); const gl = g?.[i - s.first];
  usePack('roots'); return <View>{e ? <View style={{ marginBottom: 14 }}><Wait error={e} retry={retry} /></View> : null}{wordSlices(i).map((w, n) => { const root = rootOf(i, n); const x = gl?.[n]; return (
    <Tap key={n} disabled={!root} onPress={() => root && router.push(`/root/${encodeURIComponent(root)}`)} accessibilityLabel={`${x?.t ?? w.text}${root ? '. See its root' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, borderBottomWidth: 1, borderBottomColor: th.line }}>
      <View style={{ flex: 1, gap: 2 }}>{x ? <T v="strong">{x.t}</T> : null}{x ? <T v="meta" tone="soft">{x.tr}</T> : null}{root ? <T v="meta" tone="gold">Root {inline(root)}, {rootEntry(root)!.count} in the Quran</T> : null}</View><T v="arabic" style={{ fontSize: 28, lineHeight: 58 }}>{w.text}</T></Tap>); })}
    <T v="meta" tone="faint" style={{ marginTop: 16 }}>Word meanings from Quran.com. Roots from the Quranic Arabic Corpus.</T></View>;
}
function Compare({ i }: { i: number }) {
  const [, n] = useState(0); useEffect(() => { Promise.all(CATALOG.map((c) => loadTranslation(c.id))).then(() => n(1)); }, []); const router = useRouter();
  return <View style={{ gap: 24 }}>{CATALOG.filter((c) => translationSync(c.id)).map((c) => <View key={c.id}><T v="read" selectable style={c.rtl ? { writingDirection: 'rtl', textAlign: 'right', fontFamily: undefined } : undefined}>{plainTranslit(c.id, translationSync(c.id)![i])}</T>{footnote(c.id, i) ? <T v="meta" tone="soft" style={{ marginTop: 8 }}>{footnote(c.id, i)}</T> : null}<T v="meta" tone="gold" style={{ marginTop: 7 }}>{c.title}</T><T v="meta" tone="faint">{c.author}</T></View>)}<Button kind="quiet" title="More translations" onPress={() => router.push('/translations')} /></View>;
}
function Tajweed({ i }: { i: number }) {
  const th = useTheme(); const sp = tajweedSpans(i); const words = wordSlices(i); if (!sp.length) return <T tone="soft">No special rule applies in this ayah. Read each letter plainly.</T>;
  return <View>{RULES.map((r, id) => { const hit = sp.filter((x) => x[2] === id); if (!hit.length) return null; const w = [...new Set(hit.map(([a]) => words.findIndex((x) => a >= x.at && a <= x.at + x.text.length)))].filter((n) => n >= 0); return (
    <View key={r.id} style={{ paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: th.line, gap: 3 }}><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: tajweedColour(id, th.dark) ?? 'transparent', borderWidth: 1, borderColor: tajweedColour(id, th.dark) ?? th.faint }} /><T v="strong">{r.name}</T></View><T v="meta" tone="soft">{r.note}</T><T v="arabic" style={{ fontSize: 24, lineHeight: 50 }}>{w.map((n, k) => <Fragment key={n}>{k ? '   ' : ''}<TajweedWord text={words[n].text} at={words[n].at} spans={sp} /></Fragment>)}</T></View>); })}
    <T v="meta" tone="faint" style={{ marginTop: 14 }}>Read from the signs of the Madinah mushaf, for the reading of Ḥafṣ, and checked against a published tajweed corpus. Learn these with a teacher; colours only show where to listen.</T></View>;
}
function Reciters({ i }: { i: number }) { return <View><T tone="soft" style={{ marginBottom: 8 }}>Hear the same ayah in different voices.</T>{RECITERS.map((r, n) => <Row key={r.id} icon="play" title={r.name} sub={r.style} right={<View />} onPress={() => void play(i, { reciter: r.id, from: i, to: i })} last={n === RECITERS.length - 1} />)}</View>; }
function Related({ i }: { i: number }) {
  const router = useRouter(); const th = useTheme(); const [h, setH] = useState<number[] | null>(null); useEffect(() => { let gone = false; const id = setTimeout(async () => { await searchReady().catch(() => {}); if (!gone) setH(relatedAyahs(i).map((x) => x.ayah)); }, 60); return () => { gone = true; clearTimeout(id); }; }, [i]);
  if (!h) return <ActivityIndicator color={th.gold} />; return <View><T v="meta" tone="faint" style={{ marginBottom: 6 }}>Ayahs whose translations read closest in meaning. Matched on your device, not by a scholar.</T>{h.map((a) => <AyahCard key={a} ayah={a} onPress={() => router.push(`/ayah?i=${a}`)} />)}</View>;
}
/** Ayahs with the same run of words, the ones a memoriser slips between. What they share is plain and what differs is gold. */
function Alike({ i }: { i: number }) {
  const th = useTheme(); const router = useRouter(); const list = useMemo(() => similar(i), [i]); if (!list.length) return <T tone="soft">No other ayah shares a long run of words with this one.</T>;
  return <View><T v="meta" tone="faint" style={{ marginBottom: 6 }}>Ayahs that share a run of words with this one, and are easy to mix up when reciting. What differs is in gold.</T>{list.map((x) => <Tap key={x.ayah} scale={0.99} onPress={() => router.push(`/ayah?i=${x.ayah}&tab=similar`)} accessibilityLabel={`${surahOf(x.ayah).name} ${refOf(x.ayah).ayah}`} style={{ paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: th.line }}><T v="meta" tone="gold">{surahOf(x.ayah).name} {keyOf(x.ayah)}. {x.words} words the same</T><Same ayah={x.ayah} from={x.there} to={x.there + x.words} /></Tap>)}</View>;
}
function Same({ ayah, from, to }: { ayah: number; from: number; to: number }) { const th = useTheme(); const g = useScript(ayah, false); return <Text accessibilityLanguage="ar" style={{ fontFamily: F.quran, fontSize: g ? 28 : 25, lineHeight: 62, color: th.gold, textAlign: 'right', writingDirection: 'rtl', marginTop: 4, ...g?.st() }}>{wordsOf(ayah).map((w, n) => <Text key={n} style={n >= from && n < to ? { color: th.quran } : undefined}>{g ? g.t(n) : w} </Text>)}</Text>; }
export function AyahCard({ ayah, onPress }: { ayah: number; onPress: () => void }) { const th = useTheme(); const r = refOf(ayah); return <Tap scale={0.99} onPress={onPress} accessibilityLabel={`${surahOf(ayah).name} ${r.ayah}`} style={{ paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: th.line }}><T v="meta" tone="gold">{surahOf(ayah).name} {r.surah}:{r.ayah}</T><QuranText ayah={ayah} size={24} mark={false} style={{ marginTop: 4 }} /><T v="read" tone="soft" style={{ marginTop: 8, fontSize: 16, lineHeight: 24.5 }}>{translationSync('hilali')![ayah]}</T></Tap>; }
