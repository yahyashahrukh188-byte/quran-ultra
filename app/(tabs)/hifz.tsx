import { useRouter } from '../../src/ui/go';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { JUZ, SURAHS, matchSurahs, pageOf, refOf, surahOf, wordCount } from '../../src/data/quran';
import { Atmosphere } from '../../src/design/Atmosphere';
import { useTheme } from '../../src/design/theme';
import { addDays, divide, isDue, type Portion } from '../../src/hifz/schedule';
import { accuracy, mistakes } from '../../src/hifz/mistakes';
import { isKnown, useHifz } from '../../src/state/hifz';
import { today } from '../../src/state/library';
import { GildedEdge } from '../../src/ui/GildedEdge';
import { Icon } from '../../src/ui/Icon';
import { Button, Choice, IconButton, Page, Row, Section, T, Tap, TextLink, styles, pane } from '../../src/ui/kit';
import { Sheet } from '../../src/ui/Sheet';

export const spanName = (from: number, to: number) => { const s = surahOf(from); const a = refOf(from).ayah; const b = refOf(to).ayah; const e = surahOf(to); return e.n !== s.n ? `${s.name} ${a} to ${e.name} ${b}` : from === s.first && b === s.count ? s.name : a === b ? `${s.name}, ayah ${a}` : `${s.name}, ayahs ${a} to ${b}`; };
export const dueText = (p: Portion, d: string) => { if (p.due <= d) return p.reviews.length ? 'Ready to go over' : 'New'; return p.due === addDays(d, 1) ? 'Tomorrow' : `In ${Math.round((Date.parse(p.due) - Date.parse(d)) / 86400000)} days`; };
export default function Hifz() {
  const th = useTheme(); const router = useRouter(); const h = useHifz(); const d = today(); const [plan, setPlan] = useState(false); const due = h.portions.filter((p) => isDue(p, d)); const later = h.portions.filter((p) => !isDue(p, d)).sort((a, b) => (a.due < b.due ? -1 : 1));
  const held = useMemo(() => { const m: Record<number, true> = {}; for (const p of h.portions) if (p.stage === 'review') for (let i = p.from; i <= p.to; i++) m[pageOf(i)] = true; return m; }, [h.portions]);
  const weak = useMemo(() => h.portions.flatMap((p) => Object.entries(p.weak).map(([a, n]) => ({ a: Number(a), n }))).sort((x, y) => y.n - x.n).slice(0, 5), [h.portions]); const ayahs = h.portions.filter((p) => p.stage === 'review').reduce((n, p) => n + p.to - p.from + 1, 0);
  const wrong = useMemo(() => mistakes(h.takes).length, [h.takes]);
  const whole = SURAHS.filter((s) => { let c = 0; for (const p of h.portions) if (p.stage === 'review') c += Math.max(0, Math.min(p.to, s.first + s.count - 1) - Math.max(p.from, s.first) + 1); return c >= s.count; });
  return (
    <View style={{ flex: 1 }}><Page title="Memorise" atmosphere={<Atmosphere scene="desert" height={440} light={[0.85, 0.1]} density={0.45} pattern={0.8} />} refSpace={180}>
      <View style={{ marginTop: 10, ...pane(th), padding: 20 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Icon name="mic" size={26} color={th.green} /><View style={{ flex: 1 }}><T v="title">Learn with me</T><T v="meta" tone="soft">{due[0] ? spanName(due[0].from, due[0].to) : 'A teacher that listens'}</T></View></View>
        <T tone="soft" style={{ marginTop: 12 }}>{due[0] && isKnown(due[0]) ? 'Recite it from memory. Only what slips is taught again.' : 'You hear a few words, repeat them, then say them from memory. It listens, helps when you are stuck, and goes back over what slips.'}</T><Button title={due[0] ? 'Start today’s lesson' : 'Start a lesson'} style={{ marginTop: 16 }} onPress={() => router.push(due[0] ? `/learn?from=${due[0].from}&to=${due[0].to}` : '/learn')} /></View>
      <View style={{ marginTop: 4 }}><Row icon="mic" title="Just recite" sub="Start from any ayah. It finds your place and marks mistakes" onPress={() => router.push('/recite')} last={!wrong} />{wrong ? <Row icon="repeat" title="Your mistakes" sub={wrong === 1 ? 'One word to put right' : `${wrong} words to put right`} onPress={() => router.push('/mistakes')} last /> : null}</View>
      {!h.portions.length && !h.plans.length ? <View style={{ paddingTop: 26 }}><T v="display">Carry it with you</T><T tone="soft" style={{ marginTop: 10 }}>Choose what you want to learn. It is divided into small portions, and each one comes back just before you would forget it.</T><Button title="Choose a passage" style={{ alignSelf: 'flex-start', marginTop: 22 }} onPress={() => setPlan(true)} />
        </View>
        : <>
          <View style={{ paddingTop: 14 }}><T v="display">{due.length ? (due.length === 1 ? 'One portion for today' : `${due.length} portions for today`) : 'Nothing left for today'}</T><T tone="soft" style={{ marginTop: 6 }}>{due.length ? 'Go at your own pace. Whatever you leave will wait.' : 'Rest, or begin something new.'}</T></View>
          <View style={{ marginTop: 8 }}>{due.map((p) => <PortionRow key={p.id} p={p} d={d} />)}</View>
          {h.plans.map((p) => { const all = divide(p.from, p.to, wordCount, p.pace).length; const done = all - p.queue.length; return <Section key={p.id} title={p.name} action={<IconButton name="trash" size={17} color={th.faint} label={`Remove plan ${p.name}`} onPress={() => h.removePlan(p.id)} style={{ marginRight: -12 }} />}><T tone="soft">{done} of {all} portions begun</T><View style={{ height: 2, backgroundColor: th.line, marginVertical: 12 }}><View style={{ height: 2, width: `${(done / all) * 100}%`, backgroundColor: th.gold }} /></View>{p.queue[0] ? <Button kind="quiet" title={`Begin ${spanName(...p.queue[0])}`} onPress={() => { const n = h.startNext(p.id); if (n) router.push(`/learn?from=${n.from}&to=${n.to}`); }} /> : <T tone="gold">Every portion has begun.</T>}</Section>; })}
          <Section title="What you hold"><GildedEdge read={held} height={36} /><T tone="soft" style={{ marginTop: 10 }}>{ayahs} {ayahs === 1 ? 'ayah' : 'ayahs'} memorised{whole.length ? `, with ${whole.length === 1 ? `${whole[0].name} complete` : `${whole.length} surahs complete`}` : ''}</T></Section>
          {weak.length ? <Section slab title="Worth extra care">{weak.map((w, i) => <Row key={w.a} title={spanName(w.a, w.a)} sub={w.n === 1 ? 'Slipped once' : `Slipped ${w.n} times`} onPress={() => router.push(`/read?ayah=${w.a}`)} last={i === weak.length - 1} />)}</Section> : null}
          {later.length ? <Section title="Coming back later">{later.slice(0, 20).map((p) => <PortionRow key={p.id} p={p} d={d} />)}</Section> : null}
          <View style={{ marginTop: 28, flexDirection: 'row', gap: 26 }}><TextLink title="Choose another passage" onPress={() => setPlan(true)} /></View></>}
      <Section slab title="Together"><Row icon="people" title="Memorisation groups" sub="Share your progress with family, friends or a teacher" onPress={() => router.push('/groups')} last /></Section>
      {h.takes.length ? <Section slab title="Earlier recitations">{h.takes.slice(0, 4).map((t, i, a) => <Row key={t.id} title={spanName(t.from, t.to)} sub={`${new Date(t.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}, ${`${Math.floor(accuracy(t) * 100)}% right`}`} onPress={() => router.push(`/recite?take=${t.id}`)} last={i === a.length - 1} />)}</Section> : null}
    </Page><PlanSheet open={plan} onClose={() => setPlan(false)} /></View>
  );
}
function PortionRow({ p, d }: { p: Portion; d: string }) { const th = useTheme(); const router = useRouter(); const due = isDue(p, d); return <Tap onPress={() => router.push(`/learn?from=${p.from}&to=${p.to}`)} accessibilityLabel={`${spanName(p.from, p.to)}, ${dueText(p, d)}`} style={{ paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: th.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><T v="strong">{spanName(p.from, p.to)}</T><T v="meta" tone={due ? 'gold' : 'soft'}>{dueText(p, d)}</T></View><View style={{ flexDirection: 'row', gap: 3 }}>{p.reviews.slice(-6).map((r, i) => <View key={i} style={{ width: 3, height: r.grade === 'fluent' ? 18 : r.grade === 'hesitant' ? 12 : 6, alignSelf: 'flex-end', backgroundColor: r.grade === 'fluent' ? th.gold : th.faint }} />)}</View></Tap>; }
function PlanSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th = useTheme(); const h = useHifz(); const [q, setQ] = useState(''); const [pick, setPick] = useState<{ name: string; from: number; to: number } | null>(null); const [pace, setPace] = useState(40); const found = q.trim() ? matchSurahs(q).slice(0, 6) : [];
  const surah = (n: number) => { const s = SURAHS[n - 1]; return { name: s.name, from: s.first, to: s.first + s.count - 1 }; }; const n = pick ? divide(pick.from, pick.to, wordCount, pace).length : 0;
  return <Sheet open={open} onClose={onClose} title="What would you like to learn?" tall><TextInput value={q} onChangeText={(t) => { setQ(t); setPick(null); }} placeholder="Find a surah" placeholderTextColor={th.faint} style={styles(th).field} accessibilityLabel="Find a surah" />
    <View style={{ height: 14 }} />{found.length ? found.map((s) => <Row key={s.n} title={s.name} sub={`${s.meaning}, ${s.count} ayahs`} onPress={() => { setPick(surah(s.n)); setQ(''); }} />) : <Choice<string> value={pick?.name ?? ''} onChange={(k) => setPick(k === 'juz30' ? { name: 'juz30', from: JUZ[29], to: 6235 } : surah(Number(k.slice(1)) || 1))} items={[...[112, 103, 108, 93, 87, 78, 67, 36, 18, 2].map((x) => ({ key: `s${x}`, label: SURAHS[x - 1].name })), { key: 'juz30', label: 'The thirtieth juz' }].map((x) => (x.key.startsWith('s') && pick?.name === x.label ? { ...x, key: pick.name } : x))} />}
    {pick ? <View style={{ marginTop: 26, gap: 12 }}><T v="heading">{pick.name === 'juz30' ? 'The thirtieth juz' : pick.name}</T><T v="label" tone="soft">How much at a time</T><Choice items={[{ key: 15, label: 'A line or two' }, { key: 40, label: 'About a third of a page' }, { key: 70, label: 'Half a page' }, { key: 130, label: 'A page' }]} value={pace} onChange={setPace} /><T tone="soft">{n === 1 ? 'One portion.' : `${n} portions. Begin a new one whenever the last feels settled.`}</T><Button title="Begin" style={{ marginTop: 8 }} onPress={() => { h.addPlan(pick.name === 'juz30' ? 'The thirtieth juz' : pick.name, pick.from, pick.to, pace); setPick(null); onClose(); }} /></View> : null}</Sheet>;
}
