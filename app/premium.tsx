import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { backUp, lastBackup, restore } from '../src/account/backup';
import { ON_SALE } from '../src/account/premium';
import { useAccount } from '../src/account/session';
import { SOUNDS } from '../src/audio/nature';
import { useTheme } from '../src/design/theme';
import { useSettings } from '../src/state/settings';
import { Button, Choice, Page, Row, Section, T } from '../src/ui/kit';
import { Icon } from '../src/ui/Icon';
import { Sheet } from '../src/ui/Sheet';
const FREE = ['The whole Quran, every translation and tafsir', 'Every reciter, speed and repeat after the reciter', 'Memorising, and the app checking your recitation', 'Groups, tasbih, prayer times and Ramadan times', 'Sleep timer and downloads in the phone app'];
export default function Premium() {
  const th = useTheme(); const router = useRouter(); const s = useSettings(); const me = useAccount((x) => x.me); const [at, setAt] = useState<string | null>(null); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false); const [sure, setSure] = useState(false); useEffect(() => { if (me) void lastBackup().then(setAt).catch(() => {}); }, [me]);
  const run = (f: () => Promise<void>, ok: string) => { setBusy(true); setNote(''); f().then(() => { setNote(ok); return lastBackup().then(setAt); }).catch((e: Error) => setNote(e.message)).finally(() => setBusy(false)); };
  return <View style={{ flex: 1 }}><Page back title="Premium" refSpace={40}><T v="display" style={{ marginTop: 14 }}>A little more</T><T tone="soft" style={{ marginTop: 8 }}>{ON_SALE ? 'Extras that make the app more your own.' : 'Everything here is free while we are testing. Nothing is for sale yet, and you will not be charged.'}</T>
    <Section title="Nature sounds"><T tone="soft" style={{ marginBottom: 12 }}>A quiet sound beneath the recitation. It starts when you press play.</T><Choice items={SOUNDS.map((x) => ({ key: x.key as string, label: x.label }))} value={s.sound} onChange={(sound) => s.set({ sound })} />{s.sound !== 'off' ? <View style={{ marginTop: 12 }}><Choice items={[{ key: 0.15, label: 'Very soft' }, { key: 0.35, label: 'Soft' }, { key: 0.55, label: 'Fuller' }]} value={s.soundLevel} onChange={(soundLevel) => s.set({ soundLevel })} /></View> : null}</Section>
    <Section slab title="My progress"><Row icon="eye" title="See your weeks" sub="Days in a row, pages, minutes and more" onPress={() => router.push('/insights')} last /></Section>
    <Section title="Backup">{me ? <><T tone="soft">{at ? `Last saved ${new Date(at).toLocaleString()}` : 'Not saved yet.'} Your bookmarks, notes, memorisation and progress.</T><View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}><Button title="Save now" busy={busy} onPress={() => run(backUp, 'Saved.')} />{at ? <Button kind="quiet" title="Bring back" onPress={() => setSure(true)} /> : null}</View></> : <Row title="Sign in to keep a backup" sub="So nothing is lost with your phone" onPress={() => router.push('/account?mode=in')} last />}{note ? <T tone="gold" style={{ marginTop: 10 }}>{note}</T> : null}</Section>
    <Section title="More questions"><T tone="soft">Up to 200 questions a day for the companion, once Premium opens.</T></Section>
    <Section title="Always free"><View style={{ gap: 12 }}>{FREE.map((x) => <View key={x} style={{ flexDirection: 'row', gap: 12 }}><Icon name="check" size={18} color={th.gold} /><T style={{ flex: 1 }}>{x}</T></View>)}</View></Section></Page>
    <Sheet open={sure} onClose={() => setSure(false)} title="Bring back your backup?"><T tone="soft">Bookmarks, notes, memorisation and progress on this device will be replaced with the saved copy.</T><Button title="Replace with the backup" style={{ marginTop: 16 }} onPress={() => { setSure(false); run(restore, 'Your backup is back.'); }} /></Sheet></View>;
}
