import { useFocusEffect } from 'expo-router';
import { useRouter } from '../src/ui/go';
import { useCallback, useState } from 'react';
import { ActivityIndicator, TextInput, View } from 'react-native';
import { createGroup, joinGroup, myGroups, type Group } from '../src/account/groups';
import { useAccount } from '../src/account/session';
import { accountsOn } from '../src/account/config';
import { JUZ, SURAHS, matchSurahs } from '../src/data/quran';
import { Atmosphere } from '../src/design/Atmosphere';
import { useTheme } from '../src/design/theme';
import { Button, Choice, Page, Row, Section, Stepper, T, TextLink, styles } from '../src/ui/kit';
import { Sheet } from '../src/ui/Sheet';
import { NotYet } from './account';
import { spanName } from './(tabs)/hifz';

export default function Groups() {
  const router = useRouter(); const me = useAccount((s) => s.me); const ready = useAccount((s) => s.ready); const [list, setList] = useState<Group[] | null>(null); const [error, setError] = useState(''); const [sheet, setSheet] = useState<'new' | 'join' | null>(null);
  const load = useCallback(() => { if (!me) return; setError(''); myGroups().then(setList).catch((e: Error) => setError(e.message)); }, [me]); useFocusEffect(load);
  return (
    <View style={{ flex: 1 }}><Page back title="Groups" refSpace={50} atmosphere={<Atmosphere scene="desert" height={380} light={[0.8, 0.1]} density={0.5} pattern={0.7} />}>
      <View style={{ paddingTop: 14, paddingBottom: 22 }}><T v="display">Memorise together</T><T tone="soft" style={{ marginTop: 8 }}>A private circle for family, friends or a class. Choose a passage, see how everyone is getting on, and encourage each other.</T></View>
      {accountsOn ? null : <NotYet />}
      {me ? <>{error ? <View style={{ gap: 10 }}><T tone="error">{error}</T><TextLink title="Try again" onPress={load} /></View> : !list ? <ActivityIndicator /> : list.length ? list.map((g, i) => <Row key={g.id} title={g.name} sub={spanName(g.from, g.to)} onPress={() => router.push(`/group/${g.id}`)} last={i === list.length - 1} />) : <T tone="soft">You are not in a group yet.</T>}
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}><Button title="Start a group" onPress={() => setSheet('new')} /><Button kind="quiet" title="Join with a code" onPress={() => setSheet('join')} /></View></>
        : ready && accountsOn ? <View style={{ flexDirection: 'row', gap: 12 }}><Button title="Create an account" onPress={() => router.push('/account?mode=up')} /><Button kind="quiet" title="Sign in" onPress={() => router.push('/account?mode=in')} /></View> : null}
      <Section slab title="How it works"><Row icon="people" title="Private by design" sub="People join only with the code you give them. There is no public list" /><Row icon="hifz" title="Progress that fills itself in" sub="Your memorisation in the app is counted towards the group’s passage" /><Row icon="star" title="Encouragement, not chat" sub="Share what you learned, and send a māshāʾ Allāh" /><Row icon="eye" title="See an example" sub="With invented people" onPress={() => router.push('/group/example')} last /></Section>
    </Page><NewGroup open={sheet === 'new'} onClose={() => setSheet(null)} onDone={(id) => { setSheet(null); router.push(`/group/${id}`); }} /><Join open={sheet === 'join'} onClose={() => setSheet(null)} onDone={(id) => { setSheet(null); router.push(`/group/${id}`); }} /></View>
  );
}
function NewGroup({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (id: string) => void }) {
  const th = useTheme(); const [name, setName] = useState(''); const [q, setQ] = useState(''); const [pick, setPick] = useState<[number, number]>([SURAHS[66].first, SURAHS[66].first + SURAHS[66].count - 1]); const [weekly, setWeekly] = useState(3); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const found = q.trim() ? matchSurahs(q).slice(0, 5) : []; const whole = (n: number): [number, number] => [SURAHS[n - 1].first, SURAHS[n - 1].first + SURAHS[n - 1].count - 1];
  const make = () => { if (name.trim().length < 2) return setError('Give the group a name.'); setBusy(true); setError(''); createGroup(name.trim(), pick[0], pick[1], weekly).then((id) => { setName(''); onDone(id); }).catch((e: Error) => setError(e.message)).finally(() => setBusy(false)); };
  return <Sheet open={open} onClose={onClose} title="Start a group" tall><TextInput value={name} onChangeText={setName} placeholder="Name of the group" placeholderTextColor={th.faint} accessibilityLabel="Name of the group" maxLength={40} style={styles(th).field} />
    <T v="label" tone="soft" style={{ marginTop: 24, marginBottom: 10 }}>What you will memorise</T><Choice items={[...[67, 36, 18, 55, 78].map((n) => ({ key: SURAHS[n - 1].first, label: SURAHS[n - 1].name })), { key: -30, label: 'The thirtieth juz' }]} value={pick[0] === JUZ[29] && pick[1] === 6235 ? -30 : pick[0]} onChange={(k) => { setQ(''); setPick(k === -30 ? [JUZ[29], 6235] : whole(SURAHS.findIndex((s) => s.first === k) + 1)); }} />
    <TextInput value={q} onChangeText={setQ} placeholder="Or find another surah" placeholderTextColor={th.faint} accessibilityLabel="Find another surah" style={[styles(th).field, { marginTop: 14 }]} />{found.map((s) => <Row key={s.n} title={s.name} sub={`${s.count} ayahs`} onPress={() => { setPick(whole(s.n)); setQ(''); }} />)}
    <T tone="gold" style={{ marginTop: 12 }}>{spanName(...pick)}</T><View style={{ marginTop: 10 }}><Row title="Days each week" sub="A shared aim" right={<Stepper label="Days each week" value={weekly} min={1} max={7} onChange={setWeekly} />} last /></View>{error ? <T tone="error" style={{ marginTop: 8 }}>{error}</T> : null}<Button title="Start the group" busy={busy} onPress={make} style={{ marginTop: 16 }} /></Sheet>;
}
function Join({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (id: string) => void }) {
  const th = useTheme(); const [code, setCode] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const go = () => { if (code.replace(/[^a-z0-9]/gi, '').length !== 8) return setError('The code has 8 letters and numbers.'); setBusy(true); setError(''); joinGroup(code).then((id) => { setCode(''); onDone(id); }).catch((e: Error) => setError(e.message)).finally(() => setBusy(false)); };
  return <Sheet open={open} onClose={onClose} title="Join a group"><T tone="soft" style={{ marginBottom: 14 }}>Ask whoever started it for the code. Everyone in the group will see your name and your progress in its passage.</T><TextInput value={code} onChangeText={setCode} placeholder="ABCD 2345" placeholderTextColor={th.faint} accessibilityLabel="Group code" autoCapitalize="characters" autoCorrect={false} maxLength={12} onSubmitEditing={go} style={[styles(th).field, { fontSize: 22, textAlign: 'center', letterSpacing: 3, minHeight: 60 }]} />{error ? <T tone="error" style={{ marginTop: 10 }}>{error}</T> : null}<Button title="Join" busy={busy} onPress={go} style={{ marginTop: 16 }} /></Sheet>;
}
