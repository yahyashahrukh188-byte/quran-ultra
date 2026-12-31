import { useRouter } from 'expo-router';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, View, useWindowDimensions, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { findReciter } from '../audio/catalogue';
import { play, useListening, usePlayer } from '../audio/player';
import { JUZ, SURAHS, firstAyahOfPage, indexOfKey, pageOf, refOf, surahOf, wordCount } from '../data/quran';
import { DAILY, TOPICS } from '../data/topics';
import { translationSync } from '../data/translations';
import { Atmosphere } from '../design/Atmosphere';
import { contrast, toward, type Block, type Look, type Move } from '../design/look';
import { chosenScene } from '../design/sceneList';
import { inStudio, paint } from '../design/live';
import { F, GUTTER, ThemeContext, useTheme, columns, edge } from '../design/theme';
import { BookmarkButton } from '../reader/AyahSheet';
import { QuranText } from '../reader/QuranText';
import { useHifz } from '../state/hifz';
import { useKhatmPlan } from '../state/khatm';
import { today, useLibrary } from '../state/library';
import { useSettings } from '../state/settings';
import { isDue } from '../hifz/schedule';
import { Greeting } from '../ui/Greeting';
import { Icon, type IconName } from '../ui/Icon';
import { Cover, blend, cloth } from '../ui/Cover';
import { Rings, ringColors, useToday } from '../ui/Rings';
import { Sheet } from '../ui/Sheet';
import { Button, IconButton, Row, Section, Stepper, T, TAB_SPACE, Tap, TextLink, drop, pane } from '../ui/kit';
import { PRAYERS, clock, hijri, minuteOf, nextPrayer, skyTimes, timesFor, until } from '../worship/prayer';
import { Sky } from '../worship/Sky';
import { Decor, Moving } from './Decor';

/** A plain, solid surface. The only container on Home, so everything lines up and looks touchable. */
function Card({ children, onPress, label, style, accent }: { children: ReactNode; onPress?: () => void; label?: string; style?: ViewStyle; accent?: boolean }) {
  const th = useTheme(); const st: ViewStyle = { ...(accent ? drop(th, th.r) : pane(th)), padding: 22, ...style };
  return onPress ? <Tap scale={0.985} onPress={onPress} accessibilityLabel={label} style={st}>{children}</Tap> : <View style={st}>{children}</View>;
}
export function Home({ look }: { look: Look }) {
  const th = useTheme(); const router = useRouter(); const ins = useSafeAreaInsets(); const { width, height } = useWindowDimensions(); const n = columns(width); const pad = n > 1 ? edge(width, 1320) : GUTTER; const playing = usePlayer((s) => s.surah !== null); const still = useReducedMotion(); const [aims, setAims] = useState(false); const s = useSettings();
  const enter = (i: number) => (still || inStudio || look.arrive === 'none' ? undefined : look.arrive === 'rise' ? FadeInDown.delay(i * 55).duration(420) : FadeIn.delay(i * 40).duration(320)); const shown = look.home.filter((b) => !b.hidden);
  const rows: Block[][] = []; for (const b of shown) { const l = rows[rows.length - 1]; if (b.half && l?.length === 1 && l[0].half) l.push(b); else rows.push([b]); }
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>
      <Atmosphere clear scene="night" veil={n > 1 ? 0.28 : 0} light={[0.8, 0.05]} reach={0.6} density={look.dust === 'off' ? 0 : look.dust === 'quiet' ? 0.3 : 0.85} pattern={0} />
      <Animated.ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, paddingTop: ins.top + 8, paddingBottom: ins.bottom + TAB_SPACE + (playing ? 60 : 0) }}>
        <Decor kind={look.decor} top={ins.top} />
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}><View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityLabel="Suhuf"><T v="heading" style={{ fontSize: 20, ...over(th.dark && th.scene !== 'plain') }}>Suhuf</T><T v="arabic" tone="soft" style={{ fontSize: 20, lineHeight: 44, ...over(th.dark && th.scene !== 'plain') }}>صُحُف</T></View><IconButton name="search" label="Search" onPress={() => router.push('/search')} /><IconButton name="settings" label="Settings" onPress={() => router.push('/settings')} style={{ marginRight: -10 }} /></View>
        {n > 1 ? <Spread rows={rows} n={2} draw={(r, i) => <Animated.View key={r[0].id} entering={enter(i)} style={r.length > 1 ? { flexDirection: 'row', gap: 14 } : undefined}>{r.map((b) => <View key={b.id} {...mark(b)} style={r.length > 1 ? { flex: 1 } : undefined}><Part b={b} look={look} openAims={() => setAims(true)} /></View>)}</Animated.View>} /> : <View style={{ gap: 26, paddingTop: 10 }}>{rows.map((r, i) => <Animated.View key={r[0].id} entering={enter(i)} style={r.length > 1 ? { flexDirection: 'row', gap: 14 } : undefined}>{r.map((b) => <View key={b.id} {...mark(b)} style={r.length > 1 || b.half ? { flex: 1 } : undefined}><Part b={b} look={look} openAims={() => setAims(true)} /></View>)}{r.length === 1 && r[0].half ? <View style={{ flex: 1 }} /> : null}</Animated.View>)}</View>}
      </Animated.ScrollView>
      <Sheet open={aims} onClose={() => setAims(false)} title="Your aims for each day"><Row title="Read" sub="Pages" right={<Stepper label="Pages" value={s.dailyPages} min={1} max={40} onChange={(dailyPages) => s.set({ dailyPages })} />} /><Row title="Listen" sub="Minutes" right={<Stepper label="Minutes" value={s.dailyMinutes} min={5} max={240} step={5} onChange={(dailyMinutes) => s.set({ dailyMinutes })} />} last /><T v="meta" tone="faint" style={{ marginTop: 10 }}>The circles begin again at midnight. Nothing is lost if you miss a day.</T></Sheet>
    </View>
  );
}
/** Roughly how tall each part is, so a tablet's columns end near each other. */
const TALL: Partial<Record<Block['type'], number>> = { greeting: 1.3, continue: 2.6, actions: 2, listen: 2, prayer: 1.6, rings: 1.7, khatm: 0.9, ramadan: 1.4, ayah: 3, bookmarks: 1.1, often: 1.7, together: 1.4, topics: 4, juz: 2 };
function Spread({ rows, n, draw }: { rows: Block[][]; n: number; draw: (r: Block[], i: number) => ReactNode }) {
  const cols: ReactNode[][] = Array.from({ length: n }, () => []); const full = new Array<number>(n).fill(0); rows.forEach((r, i) => { let c = 0; for (let k = 1; k < n; k++) if (full[k] < full[c] - 0.01) c = k; if (i < 2) c = 0; cols[c].push(draw(r, i)); full[c] += Math.max(...r.map((b) => TALL[b.type] ?? 1.5)); });
  return <View style={{ flexDirection: 'row', gap: 34, alignItems: 'flex-start', paddingTop: 18 }}>{cols.map((c, i) => <View key={i} style={{ flex: 1, gap: 26 }}>{c}</View>)}</View>;
}
const useClock = () => { const [now, set] = useState(() => new Date()); useEffect(() => { const id = setInterval(() => set(new Date()), 30000); return () => clearInterval(id); }, []); return now; };
/** In the studio each part carries its name, so it can be picked up and moved in the preview. */
const mark = (b: Block) => (inStudio ? { nativeID: `part-${b.id}` } : {});
function Part(p: { b: Block; look: Look; openAims: () => void }) { const th = useTheme(); const tint = p.b.tint; const how = LETTERS.has(p.b.type) ? 'letters' : LISTS.has(p.b.type) ? 'list' : 'card'; const own = useMemo(() => { if (!tint) return null; if (how === 'letters') { const c = toward(tint, th.dark, (h) => contrast(h, th.bg) >= 4.5); return { ...th, gold: c, goldBright: c }; } const t = paint(th, tint); return how === 'list' ? { ...t, surface: t.wash } : t; }, [th, tint, how]);
  if (!own) return <Inside {...p} />; return <ThemeContext.Provider value={own}>{how === 'list' ? <View style={{ backgroundColor: tint, borderRadius: th.r, borderCurve: 'continuous', padding: 16 }}><Inside {...p} /></View> : <Inside {...p} />}</ThemeContext.Provider>; }
/** Parts that are only words or a drawing: their colour goes to the lettering. And parts with several cards under a heading: theirs goes behind them all. */
const LETTERS = new Set<Block['type']>(['greeting', 'words', 'art']); const LISTS = new Set<Block['type']>(['often', 'listen', 'bookmarks', 'topics', 'juz']);
function Inside({ b, look, openAims }: { b: Block; look: Look; openAims: () => void }) {
  switch (b.type) {
    case 'greeting': return <Hello line={look.greeting} />; case 'continue': return <Continue />; case 'actions': return <Actions coloured={!!b.tint} />; case 'prayer': return <Prayer />; case 'rings': return <Today onPress={openAims} />; case 'khatm': return <Khatm />; case 'ramadan': return <Ramadan />; case 'ayah': return <Daily />; case 'bookmarks': return <Marks />; case 'often': return <Often />; case 'listen': return <Now />; case 'together': return <Pair />; case 'topics': return <Topics />; case 'juz': return <Juz />; default: return <Custom b={b} />;
  }
}
function Hello({ line }: { line: string }) { const th = useTheme(); const off = useSettings((s) => s.hijriOffset); const h = hijri(useClock(), off); return <View style={{ paddingBottom: 4 }}><Greeting /><T style={{ marginTop: 6, ...over(th.dark && th.scene !== 'plain') }}>{line ? `${line}. ` : ''}{h.day} {h.monthName}</T></View>; }
/** Where you stopped, in its surah's colours. A long ayah is never cut, so its surah's name stands in for it. */
function Continue() {
  const th = useTheme(); const router = useRouter(); const last = useLibrary((s) => s.lastRead); const at = last?.ayah ?? 0; const s = surahOf(at); const words = wordCount(at); const big = useWindowDimensions().width >= 1000 ? 1.3 : 1; const go = () => router.push(`/read?ayah=${at}`);
  return <Tap scale={0.985} onPress={go} accessibilityLabel={`${last ? 'Continue reading' : 'Start reading'} ${s.name}, ayah ${refOf(at).ayah}`} style={{ borderRadius: 28, borderCurve: 'continuous', padding: 22, overflow: 'hidden', boxShadow: '0px 18px 36px -18px rgba(0,0,0,0.55)', ...cloth(s.n, 155) }}><ThemeContext.Provider value={{ ...th, quran: '#FFFFFF', gold: '#FFE6A8' }}>
    <T v="label" style={{ color: 'rgba(255,255,255,0.9)' }}>{last ? 'Continue reading' : 'Start reading'}</T>
    <View style={{ paddingVertical: 14, minHeight: 130, justifyContent: 'center' }}>{words <= 24 ? <QuranText ayah={at} size={Math.round((words <= 8 ? 36 : words <= 15 ? 30 : 25) * big)} style={{ textAlign: 'center' }} /> : <T v="arabic" style={{ fontSize: 56, lineHeight: 108, textAlign: 'center', color: '#FFFFFF' }}>{s.ar}</T>}</View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><T v="title" numberOfLines={1} style={{ color: '#FFFFFF' }}>{s.name}</T><T style={{ color: 'rgba(255,255,255,0.9)' }}>Ayah {refOf(at).ayah} of {s.count}</T></View><View style={{ height: 50, paddingHorizontal: 26, borderRadius: 25, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><T v="strong" style={{ color: '#10201C' }}>Read</T></View></View>
  </ThemeContext.Provider></Tap>;
}
function Tile({ icon, title, sub, to, green }: { green?: boolean; icon: IconName; title: string; sub: string; to: string }) { const th = useTheme(); const router = useRouter(); return <Card onPress={() => router.push(to)} label={`${title}. ${sub}`} style={{ flex: 1, padding: 16, gap: 14 }}><View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', ...pane(th, 22), backgroundColor: green ? th.greenWash : th.wash }}><Icon name={icon} size={22} color={green ? th.green : th.gold} /></View><View><T v="strong" style={{ fontSize: 17 }}>{title}</T><T v="meta" tone="soft" numberOfLines={1}>{sub}</T></View></Card>; }
/** Large coloured cards for the things to do. A design's own colour replaces theirs. */
function Actions({ coloured }: { coloured?: boolean }) {
  const th = useTheme(); const router = useRouter(); const d = today(); const due = useHifz((s) => s.portions.filter((p) => isDue(p, d)).length); const items: [IconName, string, string, string, string, string][] = [['mic', 'Recite', 'Hear your mistakes', '/recite', '#1FA97C', '#0B6349'], ['hifz', 'Memorise', due ? `${due} to review` : 'Learn by heart', '/hifz', '#3F7FE6', '#1D3F9C'], ['study', 'Ask', 'Understand an ayah', '/study', '#8F5AE0', '#4A2590'], ['people', 'Groups', 'Memorise together', '/groups', '#E0704F', '#98322C']];
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{items.map(([icon, title, sub, to, a, b]) => <Tap key={to} scale={0.97} onPress={() => router.push(to)} accessibilityLabel={`${title}. ${sub}`} style={{ flexGrow: 1, flexBasis: '45%', height: 112, borderRadius: 20, borderCurve: 'continuous', padding: 16, overflow: 'hidden', ...(coloured ? { backgroundColor: th.surface } : { backgroundColor: b, ...blend(`linear-gradient(140deg, ${a}, ${b})`) }) }}><T v="heading" style={{ color: coloured ? th.ink : '#FFFFFF' }}>{title}</T><T v="meta" style={{ color: coloured ? th.soft : 'rgba(255,255,255,0.92)' }}>{sub}</T><View style={{ position: 'absolute', right: 14, bottom: 12 }}><Icon name={icon} size={34} color={coloured ? th.gold : '#FFFFFF'} /></View></Tap>)}</View>;
}
/** Covers to press and hear, read by the chosen reciter. */
function Now() {
  const router = useRouter(); const { width } = useWindowDimensions(); const pad = columns(width) > 1 ? 0 : GUTTER; const id = useSettings((s) => s.reciter); const who = findReciter(id); const heard = useListening((s) => s.recent); const list = useMemo(() => [...new Set([...heard.map((h) => h.surah), 55, 36, 67, 19, 12, 56, 18, 93])].filter((n) => !who.surahs || who.surahs.includes(n)).slice(0, 8), [heard, who]);
  return <View style={{ gap: 14 }}><T v="title">Listen now</T><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -pad }} contentContainerStyle={{ paddingHorizontal: pad, gap: 14 }}>{list.map((n) => <Tap key={n} scale={0.97} onPress={() => { void play(SURAHS[n - 1].first, { reciter: id }); router.push('/player'); }} accessibilityLabel={`Listen to ${SURAHS[n - 1].name}, ${who.name}`} style={{ width: 146, gap: 9 }}><Cover n={n} size={146} /><View><T v="strong" numberOfLines={1}>{SURAHS[n - 1].name}</T><T v="meta" tone="soft" numberOfLines={1}>{who.name}</T></View></Tap>)}</ScrollView></View>;
}
function Pair() { return <View style={{ flexDirection: 'row', gap: 14 }}><Tile icon="people" title="Groups" sub="Memorise together" to="/groups" green /><Tile icon="download" title="Offline" sub="Recitations you keep" to="/downloads" /></View>; }
/** The next prayer. When the sky fills the page it is written on the sky itself, with the day's times on a strip of glass. */
function Prayer() {
  const th = useTheme(); const router = useRouter(); const now = useClock(); const s = useSettings(); const n = useMemo(() => nextPrayer(now, s), [now, s]); const day = today(now); const sky = useMemo(() => skyTimes(now, s), [day, s]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = timesFor(now, s); const live = chosenScene(s.scene, th.scene, inStudio) === 'auto'; const say = n ? `Next prayer ${n.name} at ${clock(n.at)}` : 'Set up prayer times'; const open = () => router.push('/worship');
  const low = chosenScene(s.scene, th.scene, inStudio) === 'plain';
  if (!live) return <Tap scale={0.985} onPress={open} accessibilityLabel={say}><Sky times={sky} minute={minuteOf(now)} hijriDay={hijri(now, s.hijriOffset).day} style={{ height: low ? 176 : 232, borderRadius: Math.max(th.r, 24) }}><View style={{ flex: 1, justifyContent: 'flex-end', padding: 22 }}><T v="label" style={{ color: 'rgba(255,255,255,0.88)', ...over(true) }}>{n ? `Next prayer, ${until(n.at, now).toLowerCase()}` : 'Prayer times'}</T><T v="display" numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FFFFFF', fontSize: 34, lineHeight: 43, ...over(true) }}>{n ? `${n.name} ${clock(n.at)}` : 'Choose your city'}</T></View></Sky></Tap>;
  return <Tap scale={0.985} onPress={open} accessibilityLabel={say} style={{ paddingTop: 74 }}>
    <T v="strong" style={{ fontSize: 17, ...over(th.dark && th.scene !== 'plain') }}>{n ? `${n.name}, ${until(n.at, now).toLowerCase()}` : 'Prayer times'}</T><T v="display" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: n ? 62 : 36, lineHeight: n ? 74 : 46, letterSpacing: -1, ...over(th.dark && th.scene !== 'plain') }}>{n ? clock(n.at) : 'Choose your city'}</T>
    {t && n ? <View style={{ ...pane(th, 26), flexDirection: 'row', marginTop: 18, padding: 7 }}>{PRAYERS.filter((p) => p.id !== 'sunrise').map((p) => { const on = p.id === n.id; return <View key={p.id} style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: 12, borderRadius: 20, ...(on ? drop(th, 20) : {}) }}><T v="meta" numberOfLines={1} style={{ fontSize: 12.5, color: on ? th.onGold : th.soft }}>{p.name}</T><T v="strong" numberOfLines={1} style={{ fontSize: 15, color: on ? th.onGold : th.ink, fontVariant: ['lining-nums', 'tabular-nums'] }}>{clock(on ? n.at : t[p.id]).replace(/\s?[AP]M/i, '')}</T></View>; })}</View> : null}</Tap>;
}
/** A soft shadow under words that lie straight on the sky. */
const over = (dark: boolean) => (dark ? { textShadow: '0px 1px 3px rgba(6,18,40,0.45), 0px 2px 18px rgba(6,18,40,0.6)' } : {}) as TextStyle;
function Today({ onPress }: { onPress: () => void }) { const th = useTheme(); const goals = useToday(); return <Card onPress={onPress} label={`Today. ${goals.map((g) => `${g.name}, ${g.text}`).join('. ')}. Change your aims`} style={{ flexDirection: 'row', alignItems: 'center', gap: 22 }}><Rings goals={goals} size={112} /><View style={{ flex: 1, gap: 10 }}>{goals.map((g, i) => <View key={g.id} style={{ flexDirection: 'row', gap: 11, alignItems: 'center' }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ringColors(th.dark)[i] }} /><View><T v="label">{g.name}</T><T v="meta" tone="soft">{g.text}</T></View></View>)}</View></Card>; }
export function Bar({ value }: { value: number }) { const th = useTheme(); return <View style={{ height: 6, borderRadius: 3, backgroundColor: th.line, overflow: 'hidden' }}><View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, Math.max(0, value * 100))}%`, backgroundColor: th.green }} /></View>; }
function Khatm() { const router = useRouter(); const th = useTheme(); const k = useKhatmPlan(); return <Card onPress={() => router.push('/khatm')} label={k ? `Finish the Quran. ${k.read} of 604 pages` : 'Plan to finish the Quran'} style={{ gap: 12 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Icon name="book" size={24} color={th.gold} /><View style={{ flex: 1 }}><T v="strong" style={{ fontSize: 17 }}>{k ? (k.done ? 'You finished the Quran' : `${Math.max(0, k.goal - k.todayDone)} pages left today`) : 'Finish the Quran'}</T><T v="meta" tone="soft">{k ? `Day ${k.dayNo}. ${k.read} of 604 pages` : 'Choose how many days, and get a daily aim'}</T></View><Icon name="forward" size={16} color={th.faint} /></View>{k ? <Bar value={k.read / 604} /> : null}</Card>; }
/** Suhoor ends at Fajr and the fast at Maghrib. Counts down to whichever comes next. */
function Ramadan() {
  const router = useRouter(); const now = useClock(); const s = useSettings(); const t = timesFor(now, s); const h = hijri(now, s.hijriOffset); if (!t) return <Card onPress={() => router.push('/worship')} label="Choose your city for iftar and suhoor times"><T v="strong" style={{ fontSize: 17 }}>Iftar and suhoor times</T><T v="meta" tone="soft">Choose your city to see them here</T></Card>;
  const day = now >= t.fajr && now < t.maghrib; const next = day ? t.maghrib : now < t.fajr ? t.fajr : timesFor(new Date(now.getTime() + 86400000), s)!.fajr; const mins = Math.max(0, Math.round((next.getTime() - now.getTime()) / 60000)); const part = day ? (now.getTime() - t.fajr.getTime()) / (t.maghrib.getTime() - t.fajr.getTime()) : 0;
  return <Card onPress={() => router.push('/worship')} label={`${day ? 'Iftar' : 'Suhoor ends'} at ${clock(next)}`} style={{ padding: 22, gap: 14 }}><View><T tone="soft">{day ? 'Iftar in' : 'Suhoor ends in'}</T><T v="display">{mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`}</T><T tone="soft">{h.month === 9 ? `Day ${h.day} of Ramadan. ` : ''}Times shown for {s.place?.name}</T></View>{day ? <Bar value={part} /> : null}<View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="label">Fajr {clock(t.fajr)}</T><T v="label">Maghrib {clock(t.maghrib)}</T></View></Card>;
}
function Daily() { const router = useRouter(); const s = useSettings(); const now = useClock(); const i = indexOfKey(DAILY[Math.floor(now.getTime() / 86400000 - now.getTimezoneOffset() / 1440) % DAILY.length])!; return <Card onPress={() => router.push(`/ayah?i=${i}`)} label={`Ayah of the day, ${surahOf(i).name} ${refOf(i).ayah}`} style={{ padding: 22 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><T tone="soft" style={{ flex: 1 }}>Ayah of the day</T><BookmarkButton ayah={i} size={21} /></View><QuranText ayah={i} size={27} style={{ textAlign: 'center' }} /><T v="read" tone="soft" center style={{ marginTop: 12 }}>{translationSync(s.translations.find((x) => translationSync(x) && x !== 'translit') ?? 'hilali')![i]}</T><T v="meta" tone="faint" center style={{ marginTop: 10 }}>{surahOf(i).name} {refOf(i).surah}:{refOf(i).ayah}</T></Card>; }
function Marks() { const router = useRouter(); const all = useLibrary((s) => s.bookmarks); const m = all.slice(0, 3); return <Card style={{ paddingVertical: 12 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 }}><T v="strong" style={{ fontSize: 17 }}>Bookmarks</T>{m.length ? <TextLink title={`See all ${all.length}`} onPress={() => router.push('/saved')} /> : null}</View>{m.length ? m.map((x, i) => <Row key={x.ayah} icon="bookmark" title={`${surahOf(x.ayah).name}, ayah ${refOf(x.ayah).ayah}`} onPress={() => router.push(`/read?ayah=${x.ayah}`)} last={i === m.length - 1} />) : <T v="meta" tone="soft" style={{ paddingBottom: 6 }}>Hold any ayah while reading to keep it here.</T>}</Card>; }
/** The surahs this person was in lately, then the ones most people return to. */
function Often() { const router = useRouter(); const th = useTheme(); const recent = useLibrary((s) => s.recent); const at = useLibrary((s) => s.lastRead?.ayah ?? 0); const list = useMemo(() => [...new Set([...recent.map((r) => surahOf(r.ayah).n), ...(new Date().getDay() === 5 ? [18] : []), 36, 67, 18, 55, 56, 112, 32])].filter((n) => n !== surahOf(at).n).slice(0, 6), [recent, at]);
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{list.map((n) => { const r = recent.find((x) => surahOf(x.ayah).n === n); return <Tap key={n} scale={0.97} onPress={() => router.push(`/read?ayah=${r?.ayah ?? SURAHS[n - 1].first}`)} accessibilityLabel={`Surah ${SURAHS[n - 1].name}`} style={{ flexGrow: 1, flexBasis: '45%', height: 58, borderRadius: 14, borderCurve: 'continuous', overflow: 'hidden', flexDirection: 'row', alignItems: 'center', backgroundColor: th.surface }}><Cover n={n} size={58} small r={0} /><T v="strong" numberOfLines={1} style={{ flex: 1, paddingHorizontal: 12, fontSize: 15 }}>{SURAHS[n - 1].name}</T></Tap>; })}</View>; }
function Topics() { const router = useRouter(); return <Section slab title="Topics" style={{ marginTop: 10 }}>{TOPICS.slice(0, 6).map((t, i) => <Row key={t.id} title={t.title} sub={t.line} onPress={() => router.push(`/topic/${t.id}`)} last={i === 5} />)}</Section>; }
function Juz() { const router = useRouter(); return <Card><T v="strong" style={{ fontSize: 17, marginBottom: 6 }}>Jump to a juz</T><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{JUZ.map((i, n) => <Tap key={n} onPress={() => router.push(`/read?ayah=${i}`)} accessibilityLabel={`Juz ${n + 1}`} style={{ width: '16.666%', height: 46, alignItems: 'center', justifyContent: 'center' }}><T v="strong" tone="soft">{n + 1}</T></Tap>)}</View></Card>; }
/** Parts made in the studio. */
function Custom({ b }: { b: Block }) {
  const th = useTheme(); const router = useRouter(); const move = (b.move ?? 'none') as Move; const accent = b.fill === 'accent' && !b.tint; const c = accent ? { color: th.onGold } : undefined; const mid = b.align === 'center';
  if (b.type === 'space') return <View style={{ height: b.size }} />;
  if (b.type === 'art') return b.path ? <View style={{ alignItems: 'center' }}><Moving move={move}><Svg width={b.size} height={b.size} viewBox="0 0 100 100"><Path d={b.path} fill={b.fill === 'none' ? 'none' : th.gold} stroke={th.gold} strokeWidth={b.fill === 'none' ? 1.6 : 0} strokeLinejoin="round" strokeLinecap="round" /></Svg></Moving></View> : null;
  const inside = <Fragment>{b.title ? <T v={b.type === 'words' ? 'title' : 'heading'} center={mid} style={c}>{b.title}</T> : null}{b.text ? <T center={mid} tone="soft" style={c && { ...c, opacity: 0.85 }}>{b.text}</T> : null}{b.button && b.to ? (accent ? <T v="strong" center={mid} style={{ ...c, marginTop: 8 }}>{b.button}</T> : <Button title={b.button} onPress={() => router.push(b.to!)} style={{ marginTop: 8, alignSelf: mid ? 'center' : 'flex-start' }} />) : null}</Fragment>;
  return <Moving move={move}>{b.type === 'words' || b.fill === 'none' ? <View style={{ gap: 5, paddingVertical: 6 }}>{inside}</View> : <Card accent={accent} onPress={b.to ? () => router.push(b.to!) : undefined} label={[b.title, b.text].filter(Boolean).join('. ')} style={{ gap: 5 }}>{inside}</Card>}</Moving>;
}
export const firstOf = firstAyahOfPage;
