import { useRouter } from '../src/ui/go';
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { backUp, lastBackup, restore } from '../src/account/backup';
import { CAN_PAY, refreshPremium, useMember, usePlan, usePremium } from '../src/account/premium';
import { useAccount } from '../src/account/session';
import { SOUNDS } from '../src/audio/nature';
import { Atmosphere } from '../src/design/Atmosphere';
import { useTheme } from '../src/design/theme';
import { useSettings } from '../src/state/settings';
import { Button, Choice, Columns, Page, Row, Section, T, Tap, drop, pane, tick } from '../src/ui/kit';
import { Icon, type IconName } from '../src/ui/Icon';
import { Rosette } from '../src/ui/Rosette';
import { Sheet } from '../src/ui/Sheet';
const EXTRAS: [IconName, string, string][] = [['listen', 'Nature sounds', 'Rain, a stream, wind, fire or night, softly under the recitation'], ['eye', 'My progress', 'Your weeks, days in a row, pages and minutes'], ['download', 'Backup', 'Bookmarks, notes and memorisation, safe if you lose your phone'], ['study', 'More questions', 'Up to 200 a day for the assistant, once Premium opens']];
const FREE = ['The whole Quran, every translation and tafsir', 'Every reciter, speed and repeat after the reciter', 'Memorising, and the app checking your recitation', 'Groups, prayer times and Ramadan times', 'Saving recitations for offline'];
export default function Premium() {
  const th = useTheme(); const router = useRouter(); const s = useSettings(); const me = useAccount((x) => x.me); const open = usePremium(); const member = useMember(); const until = usePlan((x) => x.until); const plan = usePlan((x) => x.plan);
  const [pick, setPick] = useState<'yearly' | 'monthly'>('yearly'); const [soon, setSoon] = useState(false); const [at, setAt] = useState<string | null>(null); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false); const [sure, setSure] = useState(false);
  useEffect(() => { void refreshPremium(); }, []); useEffect(() => { if (me) void lastBackup().then(setAt).catch(() => {}); }, [me]);
  const run = (f: () => Promise<void>, ok: string) => { setBusy(true); setNote(''); f().then(() => { setNote(ok); return lastBackup().then(setAt); }).catch((e: Error) => setNote(e.message)).finally(() => setBusy(false)); };
  const day = until ? new Date(until).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : ''; const plans = ([['yearly', 'Yearly', plan.yearly], ['monthly', 'Monthly', plan.monthly]] as const);
  return <View style={{ flex: 1 }}><Page back title="" refSpace={50} atmosphere={<Atmosphere scene="arches" height={520} veil={0.35} light={[0.5, 0.1]} reach={0.7} density={0.5} pattern={0.6} />}>
    <View style={{ alignItems: 'center', paddingTop: 4 }}><Rosette size={132} /><T v="display" center style={{ marginTop: 18 }}>Suhuf Premium</T><T tone="soft" center style={{ marginTop: 8, maxWidth: 380 }}>{member ? `You have Premium until ${day}. Thank you.` : open ? 'Every extra is open to everyone while we are testing. Nothing is charged.' : plan.note || 'A few extras, for people who want more. The Quran itself is always free.'}</T></View>
    <Columns weights={[1, 1]}>
      <View style={{ ...pane(th, 24), padding: 20, gap: 18, marginTop: 26 }}>{EXTRAS.map(([icon, title, line]) => <View key={title} style={{ flexDirection: 'row', gap: 14 }}><Icon name={icon} size={22} color={th.gold} /><View style={{ flex: 1 }}><T v="strong">{title}</T><T v="meta" tone="soft">{line}</T></View></View>)}</View>
      {member ? null : <View style={{ marginTop: 26, gap: 12 }}>{plans.map(([k, name, price]) => { const on = pick === k; return <Tap key={k} onPress={() => { tick(); setPick(k); }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${name}, ${price || 'price to be announced'}`} style={{ ...pane(th, 20), flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, ...(on ? { borderColor: th.gold, borderWidth: 1.5 } : {}) }}><View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: on ? th.gold : th.faint, alignItems: 'center', justifyContent: 'center' }}>{on ? <View style={{ width: 11, height: 11, borderRadius: 6, ...drop(th, 6) }} /> : null}</View><T v="heading" style={{ flex: 1 }}>{name}</T><T v="label" tone={price ? 'ink' : 'soft'}>{price || 'Price coming soon'}</T></Tap>; })}
        <Button title={CAN_PAY ? 'Continue' : 'Payment opens soon'} onPress={() => setSoon(true)} style={{ minHeight: 54, marginTop: 4 }} /></View>}
    </Columns>
    <Locked open={open} title="Nature sounds"><T tone="soft" style={{ marginBottom: 12 }}>A quiet sound beneath the recitation. It starts when you press play.</T><Choice items={SOUNDS.map((x) => ({ key: x.key as string, label: x.label }))} value={s.sound} onChange={(sound) => s.set({ sound })} />{s.sound !== 'off' ? <View style={{ marginTop: 12 }}><Choice items={[{ key: 0.15, label: 'Very soft' }, { key: 0.35, label: 'Soft' }, { key: 0.55, label: 'Fuller' }]} value={s.soundLevel} onChange={(soundLevel) => s.set({ soundLevel })} /></View> : null}</Locked>
    <Locked open={open} title="My progress"><Row icon="eye" title="See your weeks" sub="Days in a row, pages, minutes and more" onPress={() => router.push('/insights')} last /></Locked>
    <Locked open={open} title="Backup">{me ? <><T tone="soft">{at ? `Last saved ${new Date(at).toLocaleString()}` : 'Not saved yet.'} Your bookmarks, notes, memorisation and progress. After the first time, it saves by itself once a day.</T><View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}><Button title="Save now" busy={busy} onPress={() => run(backUp, 'Saved.')} />{at ? <Button kind="quiet" title="Bring back" onPress={() => setSure(true)} /> : null}</View></> : <Row title="Sign in to keep a backup" sub="So nothing is lost with your phone" onPress={() => router.push('/account?mode=in')} last />}{note ? <T tone="gold" style={{ marginTop: 10 }}>{note}</T> : null}</Locked>
    <Section title="Always free"><View style={{ gap: 12 }}>{FREE.map((x) => <View key={x} style={{ flexDirection: 'row', gap: 12 }}><Icon name="check" size={18} color={th.gold} /><T style={{ flex: 1 }}>{x}</T></View>)}</View></Section></Page>
    <Sheet open={soon} onClose={() => setSoon(false)} title="Payment opens soon"><T tone="soft">You cannot buy Premium yet, and nothing has been charged. {open ? 'Until then, every extra on this page is yours to use.' : 'It will open here first.'}</T><Button title="OK" style={{ marginTop: 18 }} onPress={() => setSoon(false)} /></Sheet>
    <Sheet open={sure} onClose={() => setSure(false)} title="Bring back your backup?"><T tone="soft">Bookmarks, notes, memorisation and progress on this device will be replaced with the saved copy.</T><Button title="Replace with the backup" style={{ marginTop: 16 }} onPress={() => { setSure(false); run(restore, 'Your backup is back.'); }} /></Sheet></View>;
}
/** An extra, or a quiet line in its place for someone without Premium. */
function Locked({ open, title, children }: { open: boolean; title: string; children: ReactNode }) { return <Section title={title}>{open ? children : <T tone="soft">Part of Premium.</T>}</Section>; }
