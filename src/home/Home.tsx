import { useRouter } from 'expo-router';
import { Fragment, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { View, useWindowDimensions, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { usePlayer } from '../audio/player';
import { JUZ, SURAHS, firstAyahOfPage, indexOfKey, pageOf, refOf, surahOf } from '../data/quran';
import { DAILY, TOPICS } from '../data/topics';
import { translationSync } from '../data/translations';
import { Atmosphere } from '../design/Atmosphere';
import type { Block, Look, Move } from '../design/look';
import { inStudio } from '../design/live';
import { F, GUTTER, useTheme, columns, edge } from '../design/theme';
import { BookmarkButton } from '../reader/AyahSheet';
import { QuranText } from '../reader/QuranText';
import { useHifz } from '../state/hifz';
import { useKhatmPlan } from '../state/khatm';
import { today, useLibrary } from '../state/library';
import { useSettings } from '../state/settings';
import { isDue } from '../hifz/schedule';
import { fly } from '../ui/Flight';
import { Greeting } from '../ui/Greeting';
import { Icon, type IconName } from '../ui/Icon';
import { Rings, ringColors, useToday } from '../ui/Rings';
import { Sheet } from '../ui/Sheet';
import { Button, IconButton, Row, Section, Stepper, T, TAB_SPACE, Tap, TextLink, drop, pane } from '../ui/kit';
import { clock, hijri, minuteOf, nextPrayer, skyTimes, timesFor, until } from '../worship/prayer';
import { Sky } from '../worship/Sky';
import { Decor, Moving } from './Decor';

/** A plain, solid surface. The only container on Home, so everything lines up and looks touchable. */
function Card({ children, onPress, label, style, accent }: { children: ReactNode; onPress?: () => void; label?: string; style?: ViewStyle; accent?: boolean }) {
  const th = useTheme(); const st: ViewStyle = { ...(accent ? drop(th, th.r) : pane(th)), padding: 18, ...style };
  return onPress ? <Tap scale={0.985} onPress={onPress} accessibilityLabel={label} style={st}>{children}</Tap> : <View style={st}>{children}</View>;
}
export function Home({ look }: { look: Look }) {
  const th = useTheme(); const router = useRouter(); const ins = useSafeAreaInsets(); const { width, height } = useWindowDimensions(); const n = columns(width); const pad = n > 1 ? edge(width, 1320) : GUTTER - 4; const playing = usePlayer((s) => s.surah !== null); const still = useReducedMotion(); const [aims, setAims] = useState(false); const s = useSettings();
  const enter = (i: number) => (still || inStudio || look.arrive === 'none' ? undefined : look.arrive === 'rise' ? FadeInDown.delay(i * 55).duration(420) : FadeIn.delay(i * 40).duration(320)); const shown = look.home.filter((b) => !b.hidden);
  const rows: Block[][] = []; const small = (b?: Block) => !!b && (b.half || b.type === 'prayer' || b.type === 'rings'); for (const b of shown) { const l = rows[rows.length - 1]; if (small(b) && l?.length === 1 && small(l[0])) l.push(b); else rows.push([b]); }
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>
      <Atmosphere scene="night" veil={n > 1 ? 0.28 : 0} light={[0.8, 0.05]} reach={0.6} density={look.dust === 'off' ? 0 : look.dust === 'quiet' ? 0.3 : 0.85} pattern={0} />
      <Animated.ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, paddingTop: ins.top + 8, paddingBottom: ins.bottom + TAB_SPACE + (playing ? 60 : 0) }}>
        <Decor kind={look.decor} top={ins.top} />
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}><View style={{ flex: 1 }} /><IconButton name="search" label="Search" onPress={() => router.push('/search')} /><IconButton name="settings" label="Settings" onPress={() => router.push('/settings')} style={{ marginRight: -10 }} /></View>
        {n > 1 ? <Spread rows={rows} n={n} draw={(r, i) => <Animated.View key={r[0].id} entering={enter(i)} style={r.length > 1 ? { flexDirection: 'row', gap: 14 } : undefined}>{r.map((b) => <View key={b.id} style={r.length > 1 ? { flex: 1 } : undefined}><Part b={b} look={look} openAims={() => setAims(true)} /></View>)}</Animated.View>} /> : <View style={{ gap: 14, paddingTop: 10 }}>{rows.map((r, i) => <Animated.View key={r[0].id} entering={enter(i)} style={r.length > 1 ? { flexDirection: 'row', gap: 14 } : undefined}>{r.map((b) => <View key={b.id} style={r.length > 1 || b.half ? { flex: 1 } : undefined}><Part b={b} look={look} openAims={() => setAims(true)} /></View>)}{r.length === 1 && r[0].half ? <View style={{ flex: 1 }} /> : null}</Animated.View>)}</View>}
      </Animated.ScrollView>
      <Sheet open={aims} onClose={() => setAims(false)} title="Your aims for each day"><Row title="Read" sub="Pages" right={<Stepper label="Pages" value={s.dailyPages} min={1} max={40} onChange={(dailyPages) => s.set({ dailyPages })} />} /><Row title="Listen" sub="Minutes" right={<Stepper label="Minutes" value={s.dailyMinutes} min={5} max={240} step={5} onChange={(dailyMinutes) => s.set({ dailyMinutes })} />} last /><T v="meta" tone="faint" style={{ marginTop: 10 }}>The circles begin again at midnight. Nothing is lost if you miss a day.</T></Sheet>
    </View>
  );
}
/** Roughly how tall each part is, so a tablet's columns end near each other. */
const TALL: Partial<Record<Block['type'], number>> = { greeting: 1, continue: 1.7, actions: 1.1, prayer: 1.6, rings: 1.6, khatm: 0.9, ramadan: 1.4, ayah: 3, bookmarks: 0.3, often: 2.2, together: 1.4, topics: 4, juz: 2 };
function Spread({ rows, n, draw }: { rows: Block[][]; n: number; draw: (r: Block[], i: number) => ReactNode }) {
  const cols: ReactNode[][] = Array.from({ length: n }, () => []); const full = new Array<number>(n).fill(0); rows.forEach((r, i) => { let c = 0; for (let k = 1; k < n; k++) if (full[k] < full[c] - 0.01) c = k; if (i < 2) c = 0; cols[c].push(draw(r, i)); full[c] += Math.max(...r.map((b) => TALL[b.type] ?? 1.5)); });
  return <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start', paddingTop: 10 }}>{cols.map((c, i) => <View key={i} style={{ flex: 1, gap: 16 }}>{c}</View>)}</View>;
}
const useClock = () => { const [now, set] = useState(() => new Date()); useEffect(() => { const id = setInterval(() => set(new Date()), 30000); return () => clearInterval(id); }, []); return now; };
function Part({ b, look, openAims }: { b: Block; look: Look; openAims: () => void }) {
  switch (b.type) {
    case 'greeting': return <Hello line={look.greeting} />; case 'continue': return <Continue />; case 'actions': return <Actions />; case 'prayer': return <Prayer />; case 'rings': return <Today onPress={openAims} />; case 'khatm': return <Khatm />; case 'ramadan': return <Ramadan />; case 'ayah': return <Daily />; case 'bookmarks': return <Marks />; case 'often': return <Often />; case 'together': return <Pair />; case 'topics': return <Topics />; case 'juz': return <Juz />; default: return <Custom b={b} />;
  }
}
function Hello({ line }: { line: string }) { const off = useSettings((s) => s.hijriOffset); const now = useClock(); const h = hijri(now, off); return <View style={{ paddingTop: 6, paddingBottom: 10 }}><T v="label" tone="soft" style={{ marginBottom: 4 }}>{line ? `${line}. ` : ''}{now.toLocaleDateString(undefined, { weekday: 'long' })}, {h.day} {h.monthName}</T><Greeting /></View>; }
function Continue() {
  const th = useTheme(); const router = useRouter(); const last = useLibrary((s) => s.lastRead); const at = last?.ayah ?? 0; const s = surahOf(at); const p = pageOf(at);
  return <Card onPress={() => router.push(`/read?ayah=${at}`)} label={`${last ? 'Continue reading' : 'Start reading'} ${s.name}, ayah ${refOf(at).ayah}`} style={{ padding: 22, gap: 18 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T v="label" tone="soft">{last ? 'Continue reading' : 'Start reading'}</T><T v="title" style={{ marginTop: 3 }} numberOfLines={1} adjustsFontSizeToFit>{s.name}</T></View><T v="arabic" style={{ fontFamily: F.quran, fontSize: 38, lineHeight: 76 }}>{s.ar}</T></View>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}><T tone="soft" style={{ flex: 1 }}>Ayah {refOf(at).ayah}, page {p}</T><View style={{ height: 40, paddingHorizontal: 20, ...drop(th, 20), alignItems: 'center', justifyContent: 'center' }}><T v="label" style={{ color: th.onGold }}>{last ? 'Continue' : 'Open'}</T></View></View></Card>;
}
function Tile({ icon, title, sub, to, green }: { green?: boolean; icon: IconName; title: string; sub: string; to: string }) { const th = useTheme(); const router = useRouter(); return <Card onPress={() => router.push(to)} label={`${title}. ${sub}`} style={{ flex: 1, padding: 16, gap: 14 }}><View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', ...pane(th, 22), backgroundColor: green ? th.greenWash : th.wash }}><Icon name={icon} size={22} color={green ? th.green : th.gold} /></View><View><T v="strong" style={{ fontSize: 17 }}>{title}</T><T v="meta" tone="soft" numberOfLines={1}>{sub}</T></View></Card>; }
/** The four things people come for, as four clear drops of glass. */
function Actions() {
  const th = useTheme(); const router = useRouter(); const d = today(); const due = useHifz((s) => s.portions.filter((p) => isDue(p, d)).length); const items: [IconName, string, string, string][] = [['listen', 'Listen', '/listen', 'Listen. Any reciter'], ['mic', 'Recite', '/recite', 'Recite. The app checks you'], ['hifz', 'Memorise', '/hifz', 'Memorise. Learn by heart'], ['study', 'Ask', '/study', 'Ask. Understand an ayah']];
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, paddingHorizontal: 4 }}>{items.map(([icon, title, to, label]) => <Tap key={to} scale={0.9} onPress={() => router.push(to)} accessibilityLabel={label} style={{ alignItems: 'center', gap: 8, minWidth: 72 }}><View style={{ width: 64, height: 64, ...pane(th, 32), alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={26} color={th.gold} />{to === '/hifz' && due ? <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 21, height: 21, borderRadius: 11, paddingHorizontal: 5, backgroundColor: th.gold, alignItems: 'center', justifyContent: 'center' }}><T v="meta" style={{ color: th.onGold, fontSize: 12, lineHeight: 16 }}>{due}</T></View> : null}</View><T v="label">{title}</T></Tap>)}</View>;
}
function Pair() { return <View style={{ flexDirection: 'row', gap: 14 }}><Tile icon="people" title="Groups" sub="Memorise together" to="/groups" green /><Tile icon="download" title="Offline" sub="Recitations you keep" to="/downloads" /></View>; }
/** The next prayer under a small sky, with the sun or moon where it is now. */
function Prayer() {
  const router = useRouter(); const now = useClock(); const s = useSettings(); const n = useMemo(() => nextPrayer(now, s), [now, s]); const sky = useMemo(() => skyTimes(now, s), [today(now), s]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Tap onPress={() => router.push('/worship')} accessibilityLabel={n ? `Next prayer ${n.name} at ${clock(n.at)}` : 'Set up prayer times'} style={{ flex: 1, minHeight: 168 }}><Sky mini times={sky} minute={minuteOf(now)} hijriDay={hijri(now, s.hijriOffset).day} style={{ flex: 1, borderRadius: 26 }}><View style={{ flex: 1, justifyContent: 'flex-end', padding: 16 }}><T v="title" numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FFFFFF', fontSize: 19, lineHeight: 25, letterSpacing: -0.4 }}>{n ? `${n.name} ${clock(n.at)}` : 'Prayer times'}</T><T v="meta" style={{ color: 'rgba(255,255,255,0.88)' }}>{n ? until(n.at, now) : 'Choose your city'}</T></View></Sky></Tap>;
}
function Today({ onPress }: { onPress: () => void }) { const goals = useToday(); const done = goals.filter((g) => g.done >= g.of).length; return <Card onPress={onPress} label={`Today. ${goals.map((g) => `${g.name}, ${g.text}`).join('. ')}. Change your aims`} style={{ flex: 1, minHeight: 168, alignItems: 'center', justifyContent: 'space-between' }}><Rings goals={goals} size={96} /><T v="label" tone="soft" numberOfLines={1}>{done === 3 ? 'All done today' : goals[0].text}</T></Card>; }
export function Bar({ value }: { value: number }) { const th = useTheme(); return <View style={{ height: 6, borderRadius: 3, backgroundColor: th.line, overflow: 'hidden' }}><View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, Math.max(0, value * 100))}%`, backgroundColor: th.green }} /></View>; }
function Khatm() { const router = useRouter(); const th = useTheme(); const k = useKhatmPlan(); return <Card onPress={() => router.push('/khatm')} label={k ? `Finish the Quran. ${k.read} of 604 pages` : 'Plan to finish the Quran'} style={{ gap: 12 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Icon name="book" size={22} color={th.gold} /><View style={{ flex: 1 }}><T v="strong" style={{ fontSize: 17 }}>{k ? (k.done ? 'You finished the Quran' : `${Math.max(0, k.goal - k.todayDone)} pages left today`) : 'Finish the Quran'}</T><T v="meta" tone="soft">{k ? `Day ${k.dayNo}. ${k.read} of 604 pages` : 'Choose how many days, and get a daily aim'}</T></View><Icon name="forward" size={16} color={th.faint} /></View>{k ? <Bar value={k.read / 604} /> : null}</Card>; }
/** Suhoor ends at Fajr and the fast at Maghrib. Counts down to whichever comes next. */
function Ramadan() {
  const router = useRouter(); const now = useClock(); const s = useSettings(); const t = timesFor(now, s); const h = hijri(now, s.hijriOffset); if (!t) return <Card onPress={() => router.push('/worship')} label="Choose your city for iftar and suhoor times"><T v="strong" style={{ fontSize: 17 }}>Iftar and suhoor times</T><T v="meta" tone="soft">Choose your city to see them here</T></Card>;
  const day = now >= t.fajr && now < t.maghrib; const next = day ? t.maghrib : now < t.fajr ? t.fajr : timesFor(new Date(now.getTime() + 86400000), s)!.fajr; const mins = Math.max(0, Math.round((next.getTime() - now.getTime()) / 60000)); const part = day ? (now.getTime() - t.fajr.getTime()) / (t.maghrib.getTime() - t.fajr.getTime()) : 0;
  return <Card onPress={() => router.push('/worship')} label={`${day ? 'Iftar' : 'Suhoor ends'} at ${clock(next)}`} style={{ padding: 22, gap: 14 }}><View><T tone="soft">{day ? 'Iftar in' : 'Suhoor ends in'}</T><T v="display">{mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`}</T><T tone="soft">{h.month === 9 ? `Day ${h.day} of Ramadan. ` : ''}Times shown for {s.place?.name}</T></View>{day ? <Bar value={part} /> : null}<View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="label">Fajr {clock(t.fajr)}</T><T v="label">Maghrib {clock(t.maghrib)}</T></View></Card>;
}
function Daily() { const router = useRouter(); const s = useSettings(); const now = useClock(); const i = indexOfKey(DAILY[Math.floor(now.getTime() / 86400000 - now.getTimezoneOffset() / 1440) % DAILY.length])!; return <Card onPress={() => router.push(`/ayah?i=${i}`)} label={`Ayah of the day, ${surahOf(i).name} ${refOf(i).ayah}`} style={{ padding: 22 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><T tone="soft" style={{ flex: 1 }}>Ayah of the day</T><BookmarkButton ayah={i} size={21} /></View><QuranText ayah={i} size={27} style={{ textAlign: 'center' }} /><T v="read" tone="soft" center style={{ marginTop: 12 }}>{translationSync(s.translations.find((x) => translationSync(x) && x !== 'translit') ?? 'hilali')![i]}</T><T v="meta" tone="faint" center style={{ marginTop: 10 }}>{surahOf(i).name} {refOf(i).surah}:{refOf(i).ayah}</T></Card>; }
function Marks() { const router = useRouter(); const all = useLibrary((s) => s.bookmarks); const m = all.slice(0, 3); if (!m.length) return null; return <Card style={{ paddingVertical: 12 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 }}><T v="strong" style={{ fontSize: 17 }}>Bookmarks</T>{m.length ? <TextLink title={`See all ${all.length}`} onPress={() => router.push('/saved')} /> : null}</View>{m.length ? m.map((x, i) => <Row key={x.ayah} icon="bookmark" title={`${surahOf(x.ayah).name}, ayah ${refOf(x.ayah).ayah}`} onPress={() => router.push(`/read?ayah=${x.ayah}`)} last={i === m.length - 1} />) : <T v="meta" tone="soft" style={{ paddingBottom: 6 }}>Hold any ayah while reading to keep it here.</T>}</Card>; }
function Often() { const day = new Date().getDay(); return <View><T v="strong" style={{ fontSize: 17, marginTop: 8, marginBottom: 4 }}>Often read</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>{(day === 5 ? [18, 36, 67, 55, 56, 112] : [36, 67, 18, 55, 56, 112]).map((n) => <Quick key={n} n={n} />)}</View></View>; }
function Quick({ n }: { n: number }) { const router = useRouter(); const ref = useRef<ComponentRef<typeof View>>(null); const s = SURAHS[n - 1]; return <View style={{ width: '33.333%', padding: 5 }}><Card onPress={() => fly(ref, s.ar, { size: 24, toY: 120, toSize: 44 }, () => router.push(`/read?ayah=${s.first}`))} label={`Surah ${s.name}`} style={{ padding: 10, alignItems: 'center' }}><View ref={ref} collapsable={false}><T v="arabic" style={{ fontFamily: F.quran, fontSize: 24, lineHeight: 48 }}>{s.ar}</T></View><T v="meta" tone="soft" numberOfLines={1}>{s.name}</T></Card></View>; }
function Topics() { const router = useRouter(); return <Section slab title="Topics" style={{ marginTop: 10 }}>{TOPICS.slice(0, 6).map((t, i) => <Row key={t.id} title={t.title} sub={t.line} onPress={() => router.push(`/topic/${t.id}`)} last={i === 5} />)}</Section>; }
function Juz() { const router = useRouter(); return <Card><T v="strong" style={{ fontSize: 17, marginBottom: 6 }}>Jump to a juz</T><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{JUZ.map((i, n) => <Tap key={n} onPress={() => router.push(`/read?ayah=${i}`)} accessibilityLabel={`Juz ${n + 1}`} style={{ width: '16.666%', height: 46, alignItems: 'center', justifyContent: 'center' }}><T v="strong" tone="soft">{n + 1}</T></Tap>)}</View></Card>; }
/** Parts made in the studio. */
function Custom({ b }: { b: Block }) {
  const th = useTheme(); const router = useRouter(); const move = (b.move ?? 'none') as Move; const accent = b.fill === 'accent'; const c = accent ? { color: th.onGold } : undefined; const mid = b.align === 'center';
  if (b.type === 'space') return <View style={{ height: b.size }} />;
  if (b.type === 'art') return b.path ? <View style={{ alignItems: 'center' }}><Moving move={move}><Svg width={b.size} height={b.size} viewBox="0 0 100 100"><Path d={b.path} fill={b.fill === 'none' ? 'none' : th.gold} stroke={th.gold} strokeWidth={b.fill === 'none' ? 1.6 : 0} strokeLinejoin="round" strokeLinecap="round" /></Svg></Moving></View> : null;
  const inside = <Fragment>{b.title ? <T v={b.type === 'words' ? 'title' : 'heading'} center={mid} style={c}>{b.title}</T> : null}{b.text ? <T center={mid} tone="soft" style={c && { ...c, opacity: 0.85 }}>{b.text}</T> : null}{b.button && b.to ? (accent ? <T v="strong" center={mid} style={{ ...c, marginTop: 8 }}>{b.button}</T> : <Button title={b.button} onPress={() => router.push(b.to!)} style={{ marginTop: 8, alignSelf: mid ? 'center' : 'flex-start' }} />) : null}</Fragment>;
  return <Moving move={move}>{b.type === 'words' || b.fill === 'none' ? <View style={{ gap: 5, paddingVertical: 6 }}>{inside}</View> : <Card accent={accent} onPress={b.to ? () => router.push(b.to!) : undefined} label={[b.title, b.text].filter(Boolean).join('. ')} style={{ gap: 5 }}>{inside}</Card>}</Moving>;
}
export const firstOf = firstAyahOfPage;
