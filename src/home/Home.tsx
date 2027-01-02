import { useRouter } from '../ui/go';
import { Fragment, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { View, useWindowDimensions, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { usePlayer } from '../audio/player';
import { JUZ, SURAHS, firstAyahOfPage, indexOfKey, pageOf, refOf, surahOf } from '../data/quran';
import { DAILY, TOPICS } from '../data/topics';
import { translationSync } from '../data/translations';
import { Atmosphere } from '../design/Atmosphere';
import { contrast, full, toward, type Bag, type Block, type Look, type Move } from '../design/look';
import { useShown } from '../design/LookContext';
import { PROPS, WIDGETS } from '../design/parts';
import { holds, moment } from '../design/when';
import { El, Skinned, lettering, surface, useSkin } from '../widgets/Box';
import { Motion } from '../widgets/Motion';
import { CARDED, Widget } from '../widgets/Widgets';
import { chosenScene } from '../design/sceneList';
import { dropLook, inStudio, paint, useDraft, useTime } from '../design/live';
import { Safely } from '../design/Safely';
import { F, GUTTER, WIDE, ThemeContext, useTheme, columns, edge } from '../design/theme';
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
import { BODY, Button, IconButton, Row, Section, Stepper, T, TAB_SPACE, Tap, TextLink, drop, pane } from '../ui/kit';
import { PRAYERS, clock, hijri, minuteOf, nextPrayer, skyTimes, timesFor, until } from '../worship/prayer';
import { Sky } from '../worship/Sky';
import { Decor, Moving } from './Decor';
import { useChannel } from './useChannel';
import { useUpNext } from './useUpNext';
import { useForYou } from '../audio/useForYou';
import { ForYouCard } from '../ui/ForYou';

/** A plain, solid surface. The only container on Home, so everything lines up and looks touchable. */
function Card({ children, onPress, label, style, accent }: { children: ReactNode; onPress?: () => void; label?: string; style?: ViewStyle; accent?: boolean }) {
  const th = useTheme(); const st = useSkin(useMemo<ViewStyle>(() => ({ ...(accent ? drop(th, th.r) : pane(th)), padding: 22, ...style }), [th, accent, style]));
  return onPress ? <Tap scale={0.985} onPress={onPress} accessibilityLabel={label} style={st}>{children}</Tap> : <View style={st}>{children}</View>;
}
export function Home({ look }: { look: Look }) {
  const th = useTheme(); const router = useRouter(); const ins = useSafeAreaInsets(); const { width, height } = useWindowDimensions(); const n = columns(width); const pad = n > 1 ? edge(width, 1320) : GUTTER; const playing = usePlayer((s) => s.surah !== null); const still = useReducedMotion(); const [aims, setAims] = useState(false); const s = useSettings();
  const enter = (i: number) => (still || inStudio || look.arrive === 'none' ? undefined : look.arrive === 'rise' ? FadeInDown.delay(i * 55).duration(420) : FadeIn.delay(i * 40).duration(320)); const you = useForYou(inStudio); const next = useUpNext(); const now1 = useChannel(); const tv = (b: Block) => !!now1?.live || (!!now1?.latest && b.props?.uploads !== false); const mo = moment(useTime(30000), s, look.season?.shift); const big = width >= WIDE; const fit = (b: Block): Block => (big && b.wide ? { ...b, hidden: b.wide.hidden ?? b.hidden, style: b.wide.style ? { ...b.style, ...b.wide.style } : b.style, free: b.wide.free ?? b.free } : b); const all = look.home.map(fit).filter((b) => !b.hidden && (holds(b.when, mo, width) || (inStudio && !useDraft.getState().auto))); const loose = all.filter((b) => b.free); const shown = all.filter((b) => !b.free && (b.type !== 'foryou' || !!you?.picks.length || next.length > 0) && (b.type !== 'channel' || inStudio || tv(b)));
  const rows: Block[][] = []; for (const b of shown) { const l = rows[rows.length - 1]; if (b.half && l?.length === 1 && l[0].half) l.push(b); else rows.push([b]); }
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>
      <Atmosphere clear scene="night" veil={n > 1 ? 0.28 : 0} light={[0.8, 0.05]} reach={0.6} density={look.dust === 'off' ? 0 : look.dust === 'quiet' ? 0.3 : 0.85} pattern={0} />
      <Animated.ScrollView {...BODY} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, paddingTop: ins.top + 8, paddingBottom: ins.bottom + TAB_SPACE + (playing ? 60 : 0) }}>
        <Decor kind={look.decor} top={ins.top} /><Loose list={loose.filter((b) => b.free!.back && !b.free!.fix)} look={look} aims={() => setAims(true)} width={width} />
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}><View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityLabel="Suhuf"><El id="logo"><Ink v="heading" style={{ fontSize: 20, ...over(th.dark) }}>Suhuf</Ink></El><El id="logoAr"><Ink v="arabic" tone="gold" style={{ fontSize: 22, lineHeight: 44, ...over(th.dark) }}>صُحُف</Ink></El></View><El id="search"><Top name="search" label="Search" to="/search" /></El><El id="settings" style={{ marginRight: -10 }}><Top name="settings" label="Settings" to="/settings" /></El></View>
        {n > 1 ? <Spread rows={rows} n={n} draw={(r, i) => <Animated.View key={r[0].id} entering={enter(i)} style={r.length > 1 ? { flexDirection: 'row', gap: 14 } : undefined}>{r.map((b) => <View key={b.id} {...mark(b)} style={r.length > 1 ? { flex: 1 } : undefined}><Part b={b} look={look} openAims={() => setAims(true)} /></View>)}</Animated.View>} /> : <View style={{ gap: look.gap ?? 18, paddingTop: 12 }}>{rows.map((r, i) => <Animated.View key={r[0].id} entering={enter(i)} style={r.length > 1 ? { flexDirection: 'row', gap: 14 } : undefined}>{r.map((b) => <View key={b.id} {...mark(b)} style={r.length > 1 || b.half ? { flex: 1 } : undefined}><Part b={b} look={look} openAims={() => setAims(true)} /></View>)}{r.length === 1 && r[0].half ? <View style={{ flex: 1 }} /> : null}</Animated.View>)}</View>}
        <Loose list={loose.filter((b) => !b.free!.back && !b.free!.fix)} look={look} aims={() => setAims(true)} width={width} />
      </Animated.ScrollView>
      <Loose list={loose.filter((b) => b.free!.fix)} look={look} aims={() => setAims(true)} width={width} fixed />
      <Sheet open={aims} onClose={() => setAims(false)} title="Your aims for each day"><Row title="Read" sub="Pages" right={<Stepper label="Pages" value={s.dailyPages} min={1} max={40} onChange={(dailyPages) => s.set({ dailyPages })} />} /><Row title="Listen" sub="Minutes" right={<Stepper label="Minutes" value={s.dailyMinutes} min={5} max={240} step={5} onChange={(dailyMinutes) => s.set({ dailyMinutes })} />} last /><T v="meta" tone="faint" style={{ marginTop: 10 }}>The circles begin again at midnight. Nothing is lost if you miss a day.</T></Sheet>
    </View>
  );
}
const Ink = T; const Top = ({ name, label, to }: { name: IconName; label: string; to: string }) => { const router = useRouter(); return <IconButton name={name} label={label} onPress={() => router.push(to)} />; };
/** Parts that were put somewhere on the page by hand. Ornaments let every touch through, and the Ayah of the day always lies above them. */
function Loose({ list, look, aims, width, fixed }: { list: Block[]; look: Look; aims: () => void; width: number; fixed?: boolean }) {
  return <>{[...list].sort((a, b) => a.free!.z - b.free!.z).map((b) => { const f = b.free!; const w = f.unit === '%' ? (width * f.w) / 100 : f.w; const calm = b.type === 'deco' || b.type === 'art' || b.type === 'greet' || b.type === 'image' || b.type === 'moon'; return <View key={b.id} {...mark(b)} pointerEvents={calm && b.type !== 'moon' && !inStudio ? 'none' : 'box-none'} style={{ position: 'absolute', left: (width * f.x) / 100 - w / 2, ...(fixed && f.foot ? { bottom: f.y } : { top: f.y }), width: w, zIndex: f.back ? 0 : 2 + f.z }}><Part b={b} look={look} openAims={aims} /></View>; })}</>;
}
/** Roughly how tall each part is, so a tablet's columns end near each other. */
const TALL: Partial<Record<Block['type'], number>> = { moon: 1.5, channel: 1, calendar: 3.6, checklist: 1.9, juz30: 2.2, count: 1.9, dua: 2.6, greeting: 1.3, continue: 2.1, actions: 2.4, prayer: 1.9, rings: 1.7, khatm: 0.9, ramadan: 1.4, ayah: 3, bookmarks: 1.1, often: 2.2, foryou: 2.3, together: 1.4, topics: 4, juz: 2 };
function Spread({ rows, n, draw }: { rows: Block[][]; n: number; draw: (r: Block[], i: number) => ReactNode }) {
  const cols: ReactNode[][] = Array.from({ length: n }, () => []); const full = new Array<number>(n).fill(0); let last = 0; rows.forEach((r, i) => { let c = 0; for (let k = 1; k < n; k++) if (full[k] < full[c] - 0.01) c = k; if (i < 2) c = 0; if (r[0].type === 'channel') c = last; last = c; cols[c].push(draw(r, i)); full[c] += Math.max(...r.map((b) => TALL[b.type] ?? 1.5)); });
  return <View style={{ flexDirection: 'row', gap: 26, alignItems: 'flex-start', paddingTop: 18 }}>{cols.map((c, i) => <View key={i} style={{ flex: 1, gap: 26 }}>{c}</View>)}</View>;
}
const useClock = () => useTime(30000); const HIJRI = ['Muḥarram', 'Ṣafar', 'Rabīʿ al-Awwal', 'Rabīʿ al-Thānī', 'Jumādā al-Ūlā', 'Jumādā al-Ākhirah', 'Rajab', 'Shaʿbān', 'Ramaḍān', 'Shawwāl', 'Dhū al-Qaʿdah', 'Dhū al-Ḥijjah'];
/** In the studio each part carries its name, so it can be picked up and moved in the preview. */
const mark = (b: Block) => (inStudio ? { nativeID: `part-${b.id}` } : {});
/** One part that cannot be drawn leaves a gap, never an empty page. A published design that does this goes back to the last good one. */
const Part = (p: { b: Block; look: Look; openAims: () => void }) => <Safely onFail={() => { if (!inStudio && (p.b.type in WIDGETS || p.b.style || p.b.anim)) dropLook(); }}><Whole {...p} /></Safely>;
function Whole(p: { b: Block; look: Look; openAims: () => void }) {
  const th = useTheme(); const b = p.b; const st = b.style; const mine = useMemo(() => (st ? lettering(st, th) : null), [st, th]); const carded = CARDED.has(b.type); const n = (k: string) => (typeof st?.[k] === 'number' ? (st[k] as number) : undefined); const inner = <Tint {...p} />; if (!st && !b.anim) return b.type === 'ayah' ? <View style={{ zIndex: 60 }}>{inner}</View> : inner;
  const box: ViewStyle = { ...(b.type === 'ayah' ? { zIndex: 60 } : {}), ...(st ? { ...(carded ? {} : surface(st, th)), ...(carded ? {} : { padding: n('pad'), minHeight: n('h') || undefined }), marginTop: n('mt'), marginBottom: n('mb'), marginHorizontal: n('mx'), ...(n('w') ? { width: `${n('w')}%`, alignSelf: st.al === 'left' ? 'flex-start' : st.al === 'right' ? 'flex-end' : 'center' } : {}), opacity: n('op') !== undefined ? n('op')! / 100 : undefined, ...(n('rot') ? { transform: [{ rotate: `${n('rot')}deg` }] } : {}) } : {}) };
  const body = <Skinned bag={st ?? null}>{mine ? <ThemeContext.Provider value={mine}>{inner}</ThemeContext.Provider> : inner}</Skinned>; return b.anim ? <View style={box}><Motion a={b.anim} id={b.id}>{body}</Motion></View> : <View style={box}>{body}</View>;
}
function Tint(p: { b: Block; look: Look; openAims: () => void }) { const th = useTheme(); const tint = p.b.tint; const how = LETTERS.has(p.b.type) ? 'letters' : LISTS.has(p.b.type) ? 'list' : 'card'; const own = useMemo(() => { if (!tint) return null; if (how === 'letters') { const c = toward(tint, th.dark, (h) => contrast(h, th.bg) >= 4.5); return { ...th, gold: c, goldBright: c }; } const t = paint(th, tint); return how === 'list' ? { ...t, surface: t.wash } : t; }, [th, tint, how]);
  if (!own) return <Inside {...p} />; return <ThemeContext.Provider value={own}>{how === 'list' ? <View style={{ backgroundColor: tint, borderRadius: th.r, borderCurve: 'continuous', padding: 16 }}><Inside {...p} /></View> : <Inside {...p} />}</ThemeContext.Provider>; }
/** Parts that are only words or a drawing: their colour goes to the lettering. And parts with several cards under a heading: theirs goes behind them all. */
const LETTERS = new Set<Block['type']>(['greeting', 'words', 'art']); const LISTS = new Set<Block['type']>(['often', 'bookmarks', 'topics', 'juz']);
function Inside({ b, look, openAims }: { b: Block; look: Look; openAims: () => void }) {
  if (b.type in WIDGETS) return <Widget b={b} />; switch (b.type) {
    case 'channel': return <Widget b={b} />; case 'greeting': return <Hello line={look.greeting} b={b} />; case 'continue': return <Continue b={b} />; case 'actions': return <Actions coloured={!!b.tint} b={b} />; case 'prayer': return <Prayer />; case 'rings': return <Today onPress={openAims} />; case 'khatm': return <Khatm />; case 'ramadan': return <Ramadan />; case 'ayah': return <Daily />; case 'bookmarks': return <Marks />; case 'often': return <Often />; case 'foryou': return <ForYouCard studio={inStudio} />; case 'together': return <Pair />; case 'topics': return <Topics />; case 'juz': return <Juz />; default: return <Custom b={b} />;
  }
}
function Hello({ line, b }: { line: string; b: Block }) {
  const th = useTheme(); const set = useSettings(); const now = useTime(30000); const m = moment(now, set, useShown().season?.shift); const p = full(b.props, PROPS.greeting); const name = HIJRI[m.hijri.month - 1]; return <View style={{ paddingBottom: 4, alignItems: p.al === 'center' ? 'center' : 'flex-start' }}><Greeting p={p} />{p.date || line ? <El id="date"><T center={p.al === 'center'} style={{ marginTop: 6, ...over(th.dark) }}>{[line, p.date ? `${m.hijri.day} ${name}` : ''].filter(Boolean).join('. ')}</T></El> : null}</View>;
}
function Continue({ b }: { b: Block }) {
  const th = useTheme(); const router = useRouter(); const last = useLibrary((s) => s.lastRead); const at = last?.ayah ?? 0; const s = surahOf(at); const p = pageOf(at); const o = full(b.props, PROPS.continue); const slim = o.look === 'slim'; const round = o.shape === 'pill' ? 30 : o.shape === 'square' ? 8 : undefined;
  return <Card onPress={() => router.push(`/read?ayah=${at}`)} label={`${last ? 'Continue reading' : 'Start reading'} ${s.name}, ayah ${refOf(at).ayah}`} style={slim ? SLIM : WIDEPAD}>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><El id="contLabel" style={{ alignSelf: 'flex-start' }}><T tone="soft">{last ? 'Continue reading' : 'Start reading'}</T></El><El id="contName" style={{ alignSelf: 'flex-start' }}><T v={slim ? 'title' : 'display'} style={{ marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit>{s.name}</T></El><El id="contPlace" style={{ alignSelf: 'flex-start' }}><T tone="soft">Ayah {refOf(at).ayah}, page {p}</T></El></View>{o.arabic ? <El id="contArabic"><T v="arabic" tone="gold" style={{ fontFamily: F.quran, fontSize: slim ? 30 : 40, lineHeight: slim ? 58 : 80 }}>{s.ar}</T></El> : null}</View>
    {o.button ? <El id="contButton" glow={false} style={{ marginTop: slim ? 12 : 22 }}><Go round={round} text={last ? 'Continue' : 'Open the Quran'} /></El> : null}</Card>;
}
const SLIM: ViewStyle = { padding: 18 }, WIDEPAD: ViewStyle = { padding: 26 };
/** The main button. Its colours follow the piece it is, so a design can change it alone. */
function Go({ text, round }: { text: string; round?: number }) { const th = useTheme(); const q = useShown().pieces?.contButton; const own = q ? surface({ ...q, r: typeof q.r === 'number' && q.r >= 0 ? q.r : undefined } as never, th) : {}; const fill = (q?.bg as string) ?? th.gold.slice(0, 7); return <View style={{ height: 52, ...drop(th, Math.min(th.r, 26)), ...(round !== undefined ? { borderRadius: round } : {}), ...own, alignItems: 'center', justifyContent: 'center' }}><T v="strong" style={{ color: q?.ink ? (q.ink as string) : q?.bg ? (contrast('#17130A', fill) > 4.5 ? '#17130A' : '#FFFDF6') : th.onGold }}>{text}</T></View>; }
const TILE: Record<string, ViewStyle> = { corner: { flex: 1, padding: 16, gap: 14 }, center: { flex: 1, padding: 18, gap: 10, alignItems: 'center' }, row: { flex: 1, padding: 14, gap: 12, flexDirection: 'row', alignItems: 'center' } };
function Tile({ icon, title, sub, to, green, p }: { green?: boolean; icon: IconName; title: string; sub: string; to: string; p?: Bag }) { const th = useTheme(); const router = useRouter(); const how = (p?.look as string) ?? 'corner'; const size = (p?.icon as number) ?? 22; const ring = p?.circle !== false; return <Card onPress={() => router.push(to)} label={`${title}. ${sub}`} style={TILE[how]}>{ring ? <View style={{ width: size * 2, height: size * 2, alignItems: 'center', justifyContent: 'center', ...pane(th, size), backgroundColor: green ? th.greenWash : th.wash }}><Icon name={icon} size={size} color={green ? th.green : th.gold} /></View> : <Icon name={icon} size={size} color={th.gold} />}<View style={how === 'row' ? { flex: 1 } : how === 'center' ? { alignItems: 'center' } : undefined}><T v="strong" style={{ fontSize: 17 }}>{title}</T>{p?.sub === false ? null : <T v="meta" tone="soft" numberOfLines={1}>{sub}</T>}</View></Card>; }
function Actions({ coloured, b }: { coloured?: boolean; b: Block }) {
  const d = today(); const due = useHifz((s) => s.portions.filter((p) => isDue(p, d)).length); const p = full(b.props, PROPS.actions); const flat = p.circle === false; const all = [p.listen && <El key="l" id="tileListen" style={{ flex: 1 }}><Tile p={p} icon="listen" title="Listen" sub="Any reciter" to="/listen" green={coloured} /></El>, p.recite && <El key="r" id="tileRecite" style={{ flex: 1 }}><Tile p={p} icon="mic" title="Recite" sub="The app checks you" to="/recite" green={!flat} /></El>, p.hifz && <El key="h" id="tileHifz" style={{ flex: 1 }}><Tile p={p} icon="hifz" title="Memorise" sub={due ? `${due} for today` : 'Learn by heart'} to="/hifz" green={!flat} /></El>, p.study && <El key="s" id="tileStudy" style={{ flex: 1 }}><Tile p={p} icon="study" title="Ask" sub="Understand an ayah" to="/study" green={coloured} /></El>].filter(Boolean) as ReactNode[];
  const rows: ReactNode[][] = []; for (let i = 0; i < all.length; i += all.length === 3 ? 3 : 2) rows.push(all.slice(i, i + (all.length === 3 ? 3 : 2))); return <View style={{ gap: 14 }}>{rows.map((r, i) => <View key={i} style={{ flexDirection: 'row', gap: 14 }}>{r}</View>)}</View>;
}
function Pair() { return <View style={{ flexDirection: 'row', gap: 14 }}><Tile icon="people" title="Groups" sub="Memorise together" to="/groups" green /><Tile icon="download" title="Offline" sub="Recitations you keep" to="/downloads" /></View>; }
/** The next prayer. When the sky fills the page it is written on the sky itself, with the day's times on a strip of glass. */
function Prayer() {
  const th = useTheme(); const router = useRouter(); const now = useClock(); const s = useSettings(); const n = useMemo(() => nextPrayer(now, s), [now, s]); const day = today(now); const sky = useMemo(() => skyTimes(now, s), [day, s]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = timesFor(now, s); const live = chosenScene(s.scene, th.scene, inStudio) === 'auto'; const say = n ? `Next prayer ${n.name} at ${clock(n.at)}` : 'Set up prayer times'; const open = () => router.push('/worship');
  if (!live) return <Tap scale={0.985} onPress={open} accessibilityLabel={say}><Sky times={sky} minute={minuteOf(now)} hijriDay={hijri(now, s.hijriOffset).day} style={{ height: 232, borderRadius: Math.max(th.r, 24) }}><View style={{ flex: 1, justifyContent: 'flex-end', padding: 22 }}><T v="label" style={{ color: 'rgba(255,255,255,0.88)', ...over(true) }}>{n ? `Next prayer, ${until(n.at, now).toLowerCase()}` : 'Prayer times'}</T><T v="display" numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FFFFFF', fontSize: 34, lineHeight: 43, ...over(true) }}>{n ? `${n.name} ${clock(n.at)}` : 'Choose your city'}</T></View></Sky></Tap>;
  return <Tap scale={0.985} onPress={open} accessibilityLabel={say} style={{ paddingTop: 74 }}>
    <T v="strong" style={{ fontSize: 17, ...over(th.dark) }}>{n ? `${n.name}, ${until(n.at, now).toLowerCase()}` : 'Prayer times'}</T><T v="display" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: n ? 62 : 36, lineHeight: n ? 74 : 46, letterSpacing: -1, ...over(th.dark) }}>{n ? clock(n.at) : 'Choose your city'}</T>
    {t && n ? <View style={{ ...pane(th, 26), flexDirection: 'row', marginTop: 18, padding: 7 }}>{PRAYERS.filter((p) => p.id !== 'sunrise').map((p) => { const on = p.id === n.id; return <View key={p.id} style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: 12, borderRadius: 20, ...(on ? drop(th, 20) : {}) }}><T v="meta" numberOfLines={1} style={{ fontSize: 12.5, color: on ? th.onGold : th.soft }}>{p.name}</T><T v="strong" numberOfLines={1} style={{ fontSize: 15, color: on ? th.onGold : th.ink, fontVariant: ['lining-nums', 'tabular-nums'] }}>{clock(on ? n.at : t[p.id]).replace(/\s?[AP]M/i, '')}</T></View>; })}</View> : null}</Tap>;
}
/** A soft shadow under words that lie straight on the sky. */
const over = (dark: boolean) => (dark ? { textShadow: '0px 1px 3px rgba(6,18,40,0.45), 0px 2px 18px rgba(6,18,40,0.6)' } : {}) as TextStyle;
function Today({ onPress }: { onPress: () => void }) { const th = useTheme(); const goals = useToday(); return <Card onPress={onPress} label={`Today. ${goals.map((g) => `${g.name}, ${g.text}`).join('. ')}. Change your aims`} style={{ flexDirection: 'row', alignItems: 'center', gap: 22 }}><Rings goals={goals} size={112} /><View style={{ flex: 1, gap: 10 }}>{goals.map((g, i) => <View key={g.id} style={{ flexDirection: 'row', gap: 11, alignItems: 'center' }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ringColors(th.dark)[i] }} /><View><T v="label">{g.name}</T><T v="meta" tone="soft">{g.text}</T></View></View>)}</View></Card>; }
export function Bar({ value }: { value: number }) { const th = useTheme(); return <View style={{ height: 6, borderRadius: 3, backgroundColor: th.line, overflow: 'hidden' }}><Animated.View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, Math.max(0, value * 100))}%`, backgroundColor: th.green, transitionProperty: 'width', transitionDuration: '600ms', transitionTimingFunction: 'ease-out' }} /></View>; }
function Khatm() { const router = useRouter(); const th = useTheme(); const k = useKhatmPlan(); return <Card onPress={() => router.push('/khatm')} label={k ? `Finish the Quran. ${k.read} of 604 pages` : 'Plan to finish the Quran'} style={{ gap: 12 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Icon name="book" size={24} color={th.gold} /><View style={{ flex: 1 }}><T v="strong" style={{ fontSize: 17 }}>{k ? (k.done ? 'You finished the Quran' : `${Math.max(0, k.goal - k.todayDone)} pages left today`) : 'Finish the Quran'}</T><T v="meta" tone="soft">{k ? `Day ${k.dayNo}. ${k.read} of 604 pages` : 'Choose how many days, and get a daily aim'}</T></View><Icon name="forward" size={16} color={th.faint} /></View>{k ? <Bar value={k.read / 604} /> : null}</Card>; }
/** Suhoor ends at Fajr and the fast at Maghrib. Counts down to whichever comes next. */
function Ramadan() {
  const router = useRouter(); const now = useClock(); const s = useSettings(); const t = timesFor(now, s); const h = hijri(now, s.hijriOffset); if (!t) return <Card onPress={() => router.push('/worship')} label="Choose your city for iftar and suhoor times"><T v="strong" style={{ fontSize: 17 }}>Iftar and suhoor times</T><T v="meta" tone="soft">Choose your city to see them here</T></Card>;
  const day = now >= t.fajr && now < t.maghrib; const next = day ? t.maghrib : now < t.fajr ? t.fajr : timesFor(new Date(now.getTime() + 86400000), s)!.fajr; const mins = Math.max(0, Math.round((next.getTime() - now.getTime()) / 60000)); const part = day ? (now.getTime() - t.fajr.getTime()) / (t.maghrib.getTime() - t.fajr.getTime()) : 0;
  return <Card onPress={() => router.push('/worship')} label={`${day ? 'Iftar' : 'Suhoor ends'} at ${clock(next)}`} style={{ padding: 22, gap: 14 }}><View><T tone="soft">{day ? 'Iftar in' : 'Suhoor ends in'}</T><T v="display">{mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`}</T><T tone="soft">{h.month === 9 ? `Day ${h.day} of Ramadan. ` : ''}Times shown for {s.place?.name}</T></View>{day ? <Bar value={part} /> : null}<View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="label">Fajr {clock(t.fajr)}</T><T v="label">Maghrib {clock(t.maghrib)}</T></View></Card>;
}
function Daily() { const router = useRouter(); const s = useSettings(); const now = useClock(); const i = indexOfKey(DAILY[Math.floor(now.getTime() / 86400000 - now.getTimezoneOffset() / 1440) % DAILY.length])!; return <Card onPress={() => router.push(`/ayah?i=${i}`)} label={`Ayah of the day, ${surahOf(i).name} ${refOf(i).ayah}`} style={{ padding: 22 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><T tone="soft" style={{ flex: 1 }}>Ayah of the day</T><BookmarkButton ayah={i} size={21} /></View><QuranText ayah={i} size={27} style={{ textAlign: 'center' }} /><T v="read" tone="soft" center style={{ marginTop: 12 }}>{translationSync(s.translations.find((x) => translationSync(x) && x !== 'translit') ?? 'hilali')![i]}</T><T v="meta" tone="faint" center style={{ marginTop: 10 }}>{surahOf(i).name} {refOf(i).surah}:{refOf(i).ayah}</T></Card>; }
function Marks() { const router = useRouter(); const all = useLibrary((s) => s.bookmarks); const m = all.slice(0, 3); return <Card style={{ paddingVertical: 12 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 }}><T v="strong" style={{ fontSize: 17 }}>Bookmarks</T>{m.length ? <TextLink title={`See all ${all.length}`} onPress={() => router.push('/saved')} /> : null}</View>{m.length ? m.map((x, i) => <Row key={x.ayah} icon="bookmark" title={`${surahOf(x.ayah).name}, ayah ${refOf(x.ayah).ayah}`} onPress={() => router.push(`/read?ayah=${x.ayah}`)} last={i === m.length - 1} />) : <T v="meta" tone="soft" style={{ paddingBottom: 6 }}>Hold any ayah while reading to keep it here.</T>}</Card>; }
function Often() { const day = new Date().getDay(); return <View><T v="strong" style={{ fontSize: 17, marginTop: 8, marginBottom: 4 }}>Often read</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>{(day === 5 ? [18, 36, 67, 55, 56, 112] : [36, 67, 18, 55, 56, 112]).map((n) => <Quick key={n} n={n} />)}</View></View>; }
function Quick({ n }: { n: number }) { const router = useRouter(); const ref = useRef<ComponentRef<typeof View>>(null); const s = SURAHS[n - 1]; return <View style={{ width: '33.333%', padding: 5 }}><Card onPress={() => fly(ref, s.ar, { size: 24, toY: 120, toSize: 44 }, () => router.push(`/read?ayah=${s.first}`))} label={`Surah ${s.name}`} style={{ padding: 10, alignItems: 'center' }}><View ref={ref} collapsable={false}><T v="arabic" style={{ fontFamily: F.quran, fontSize: 24, lineHeight: 48 }}>{s.ar}</T></View><T v="meta" tone="soft" numberOfLines={1}>{s.name}</T></Card></View>; }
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
