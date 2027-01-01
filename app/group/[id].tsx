import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useRouter } from '../../src/ui/go';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Share, View } from 'react-native';
import { checkIn, cheer, endGroup, example, openGroup, removeMember, report, type CheckIn, type Circle } from '../../src/account/groups';
import { useAccount } from '../../src/account/session';
import { SURAHS, refOf, surahOf } from '../../src/data/quran';
import { useTheme } from '../../src/design/theme';
import { useHifz } from '../../src/state/hifz';
import { Icon } from '../../src/ui/Icon';
import { Button, Choice, IconButton, Page, Row, Section, Stepper, T, Tap, TextLink, tick, pane } from '../../src/ui/kit';
import { Sheet } from '../../src/ui/Sheet';
import { spanName } from '../(tabs)/hifz';

const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : m < 2880 ? 'yesterday' : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }); };
export default function GroupPage() {
  const { id } = useLocalSearchParams<{ id: string }>(); const demo = id === 'example'; const th = useTheme(); const router = useRouter(); const me = useAccount((s) => s.me); const [c, setC] = useState<Circle | null>(demo ? example : null); const [error, setError] = useState(''); const [sheet, setSheet] = useState<'in' | 'more' | 'end' | null>(null); const [who, setWho] = useState<string | null>(null); const [note, setNote] = useState('');
  const load = useCallback(() => { if (demo) return; if (!me) { if (useAccount.getState().ready) router.replace('/groups'); return; } openGroup(id).then((x) => { setC(x); setError(''); }).catch((e: Error) => setError(e.message)); }, [demo, id, me, router]); useFocusEffect(load);
  if (!c) return <Page back title="Group">{error ? <View style={{ paddingTop: 40, gap: 12 }}><T tone="error">{error}</T><TextLink title="Try again" onPress={load} /></View> : <ActivityIndicator style={{ marginTop: 60 }} />}</Page>;
  const g = c.group; const total = g.to - g.from + 1; const mine = g.owner === me?.id; const code = `${g.code.slice(0, 4)} ${g.code.slice(4)}`; const act = (f: () => Promise<void>, done = '') => f().then(() => { setNote(done); load(); }).catch((e: Error) => setNote(e.message));
  const clap = (x: CheckIn) => { tick(); setC({ ...c, checkins: c.checkins.map((y) => (y.id === x.id ? { ...y, cheered: !x.cheered, cheers: y.cheers + (x.cheered ? -1 : 1) } : y)) }); if (!demo) cheer(x.id, !x.cheered).catch(load); };
  const picked = c.members.find((m) => m.id === who);
  return (
    <View style={{ flex: 1 }}><Page back title={g.name} refSpace={120} right={demo ? undefined : <IconButton name="settings" label="Group options" onPress={() => setSheet('more')} style={{ marginRight: -10 }} />}>
      {demo ? <View style={{ borderRadius: 12, borderWidth: 1, borderColor: th.gold, backgroundColor: th.wash, padding: 14, marginTop: 6 }}><T>This is an example. These people are invented.</T></View> : null}
      <View style={{ paddingTop: 18 }}><T tone="soft">Memorising</T><T v="display">{spanName(g.from, g.to)}</T><T tone="soft" style={{ marginTop: 6 }}>{total} ayahs. Aim for {g.weekly} {g.weekly === 1 ? 'day' : 'days'} each week.</T></View>
      {note ? <T tone="gold" style={{ marginTop: 14 }}>{note}</T> : null}
      <Section slab title="Everyone">{c.members.map((m, i) => <Tap key={m.id} disabled={demo || m.id === me?.id} onPress={() => setWho(m.id)} accessibilityLabel={`${m.name}. ${m.held} of ${total} ayahs. ${m.days} days this week`} style={{ paddingVertical: 15, borderTopWidth: i ? 1 : 0, borderTopColor: th.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}><T v="strong" style={{ flex: 1 }} numberOfLines={1}>{m.name}{m.id === me?.id ? ' (you)' : ''}</T><T v="meta" tone="soft">{m.held} of {total}</T></View>
        <View style={{ height: 5, borderRadius: 3, backgroundColor: th.line, marginTop: 10, overflow: 'hidden' }}><View style={{ height: 5, borderRadius: 3, width: `${Math.min(100, (m.held / total) * 100)}%`, backgroundColor: th.gold }} /></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 }}>{Array.from({ length: g.weekly }, (_, k) => <View key={k} style={{ width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: th.gold, backgroundColor: k < m.days ? th.gold : 'transparent' }} />)}<T v="meta" tone="soft" style={{ marginLeft: 6 }}>{m.days >= g.weekly ? 'Aim reached this week' : `${m.days} of ${g.weekly} days this week`}</T></View></Tap>)}
        {!demo && c.members.length === 1 ? <T tone="soft" style={{ paddingTop: 10 }}>Only you so far. Share the code to bring people in.</T> : null}</Section>
      {!demo ? <View style={{ marginTop: 18, ...pane(th), padding: 18, flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T v="meta" tone="soft">Code to join</T><T v="title" selectable style={{ letterSpacing: 3 }}>{code}</T></View><Button kind="quiet" icon="share" title="Share" onPress={() => { Share.share({ message: `Join “${g.name}” on Suhuf to memorise ${spanName(g.from, g.to)} together. The code is ${code}` }).catch(() => setNote(`Send this code: ${code}`)); }} /></View> : null}
      <Section slab title="Lately">{c.checkins.length ? c.checkins.map((x, i) => <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: th.line }}><View style={{ flex: 1 }}><T><T v="strong">{x.who === me?.id ? 'You' : x.name}</T> {x.kind === 'new' ? 'learned' : 'went over'} {spanName(x.from, x.to)}</T><T v="meta" tone="faint" style={{ marginTop: 3 }}>{ago(x.at)}</T></View><Tap onPress={() => clap(x)} accessibilityLabel={`${x.cheered ? 'Take back' : 'Send'} māshāʾ Allāh. ${x.cheers} sent`} accessibilityState={{ selected: x.cheered }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, borderColor: x.cheered ? th.gold : th.line, backgroundColor: x.cheered ? th.wash : undefined }}><Icon name="star" size={16} color={x.cheered ? th.gold : th.soft} filled={x.cheered} />{x.cheers ? <T v="label" tone={x.cheered ? 'gold' : 'soft'}>{x.cheers}</T> : null}</Tap></View>) : <T tone="soft">Nothing shared yet. Be the first.</T>}</Section>
    </Page>
      {!demo ? <View style={{ position: 'absolute', left: 22, right: 22, bottom: 26, maxWidth: 480, alignSelf: 'center' }}><Button title="Share what you did today" onPress={() => { setNote(''); setSheet('in'); }} style={{ minHeight: 54, borderRadius: 14 }} /></View> : null}
      {!demo ? <CheckInSheet open={sheet === 'in'} onClose={() => setSheet(null)} from={g.from} to={g.to} onSend={(k, a, b) => { setSheet(null); void act(() => checkIn(g.id, k, a, b)); }} /> : null}
      <Sheet open={sheet === 'more'} onClose={() => setSheet(null)} title={g.name}><Row title="Report this group’s name" onPress={() => { setSheet(null); void act(() => report(g.id, null, 'group_name'), 'Thank you. We will look at it.'); }} last={false} />{mine ? <Row title="End this group" sub="Removes it for everyone" onPress={() => setSheet('end')} last /> : <Row title="Leave this group" onPress={() => { setSheet(null); removeMember(g.id, me!.id).then(() => router.replace('/groups')).catch((e: Error) => setNote(e.message)); }} last />}</Sheet>
      <Sheet open={sheet === 'end'} onClose={() => setSheet(null)} title="End this group?"><T tone="soft">Everyone will lose the group and everything shared in it. This cannot be undone.</T><Button kind="danger" title="End it for everyone" style={{ marginTop: 18 }} onPress={() => { setSheet(null); endGroup(g.id).then(() => router.replace('/groups')).catch((e: Error) => setNote(e.message)); }} /></Sheet>
      <Sheet open={!!picked} onClose={() => setWho(null)} title={picked?.name}><Row title="Report this name" onPress={() => { const u = who!; setWho(null); void act(() => report(g.id, u, 'name'), 'Thank you. We will look at it.'); }} last={!mine} />{mine ? <Row title="Remove from the group" sub="They could return with the code" onPress={() => { const u = who!; setWho(null); void act(() => removeMember(g.id, u)); }} last /> : null}</Sheet>
    </View>
  );
}
function CheckInSheet({ open, onClose, from, to, onSend }: { open: boolean; onClose: () => void; from: number; to: number; onSend: (k: 'new' | 'review', a: number, b: number) => void }) {
  const [kind, setKind] = useState<'new' | 'review'>('new'); const [a, setA] = useState(from); const [b, setB] = useState(Math.min(to, from + 4)); const portions = useHifz((s) => s.portions); const near = useMemo(() => portions.filter((p) => p.from <= to && p.to >= from).slice(-6), [portions, from, to]);
  const name = (i: number) => (surahOf(from).n === surahOf(to).n ? String(refOf(i).ayah) : `${refOf(i).surah}:${refOf(i).ayah}`);
  return <Sheet open={open} onClose={onClose} title="What did you do today?"><Choice items={[{ key: 'new', label: 'Learned something new' }, { key: 'review', label: 'Went over it' }]} value={kind} onChange={setKind} />
    {near.length ? <><T v="label" tone="soft" style={{ marginTop: 22, marginBottom: 10 }}>From your memorisation</T><Choice items={near.map((p) => ({ key: p.id, label: spanName(p.from, p.to) }))} value={near.find((p) => Math.max(p.from, from) === a && Math.min(p.to, to) === b)?.id ?? ''} onChange={(k) => { const p = near.find((x) => x.id === k)!; setA(Math.max(from, p.from)); setB(Math.min(to, p.to)); }} /></> : null}
    <View style={{ marginTop: 12 }}><Row title="From ayah" right={<Stepper label="From ayah" value={a} min={from} max={to} format={name} onChange={(n) => { setA(n); if (n > b) setB(n); }} />} /><Row title="To ayah" right={<Stepper label="To ayah" value={b} min={from} max={to} format={name} onChange={(n) => { setB(n); if (n < a) setA(n); }} />} last /></View>
    <Button title={`Share ${SURAHS[surahOf(a).n - 1].name}, ${name(a)} to ${name(b)}`} style={{ marginTop: 16 }} onPress={() => onSend(kind, a, b)} /></Sheet>;
}
