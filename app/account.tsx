import { useLocalSearchParams } from 'expo-router';
import { useRouter } from '../src/ui/go';
import { useState } from 'react';
import { ActivityIndicator, TextInput, View, type TextInputProps } from 'react-native';
import { NOT_YET, SHARED_NOTE, accountsOn, sharedAddress } from '../src/account/config';
import { deleteAccount, forgot, newPassword, rename, signIn, signOut, signUp, useAccount } from '../src/account/session';
import { Atmosphere } from '../src/design/Atmosphere';
import { useTheme } from '../src/design/theme';
import { useSettings } from '../src/state/settings';
import { Rosette } from '../src/ui/Rosette';
import { Sheet } from '../src/ui/Sheet';
import { Button, Page, Row, T, TextLink, styles } from '../src/ui/kit';

function Field({ label, ...p }: TextInputProps & { label: string }) { const th = useTheme(); return <View style={{ gap: 7 }}><T v="label" tone="soft">{label}</T><TextInput accessibilityLabel={label} placeholderTextColor={th.faint} {...p} style={[styles(th).field, { minHeight: 54, borderRadius: 12, opacity: p.editable === false ? 0.5 : 1 }]} /></View>; }
export function NotYet() { const th = useTheme(); const note = !accountsOn ? NOT_YET : sharedAddress ? SHARED_NOTE : ''; return !note ? null : <View style={{ borderRadius: 12, borderWidth: 1, borderColor: th.gold, backgroundColor: th.wash, padding: 16, marginBottom: 22 }}><T>{note}</T></View>; }
export default function Account() {
  const { mode } = useLocalSearchParams<{ mode?: string }>(); const { me, ready, recovering } = useAccount();
  return <Page back title={me ? 'Account' : ''} refSpace={40} atmosphere={me ? undefined : <Atmosphere height={420} light={[0.5, 0.1]} density={0.7} pattern={0.6} />}>{!ready ? <ActivityIndicator style={{ marginTop: 80 }} /> : recovering ? <Fresh /> : me ? <Mine /> : <Enter up={mode !== 'in'} />}</Page>;
}
function Enter({ up: first }: { up: boolean }) {
  const router = useRouter(); const [up, setUp] = useState(first); const [name, setName] = useState(useSettings.getState().name); const [email, setEmail] = useState(''); const [pass, setPass] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [note, setNote] = useState('');
  const run = async (f: () => Promise<void>) => { setBusy(true); setError(''); setNote(''); try { await f(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } };
  const send = () => { if (!accountsOn || busy) return; if (up && !name.trim()) return setError('Add the name your groups will see.'); if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Check the email address.'); if (up ? pass.length < 8 : !pass) return setError(up ? 'Choose a password of at least 8 characters.' : 'Enter your password.'); void run(async () => { if (up) { if (await signUp(name, email, pass)) { setPass(''); setNote(`We sent a link to ${email.trim()}. Press the link in it once, then come back and sign in here. If the page it opens looks broken, your account is still ready.`); setUp(false); return; } } else await signIn(email, pass); if (router.canGoBack()) router.back(); else router.replace('/groups'); }); };
  return <View style={{ maxWidth: 440, width: '100%', alignSelf: 'center' }}>
    <View style={{ alignItems: 'center', paddingBottom: 26 }}><Rosette size={118} /><T v="display" center style={{ marginTop: 14 }}>{up ? 'Create your account' : 'Welcome back'}</T><T tone="soft" center style={{ marginTop: 6 }}>{up ? 'For memorising together. Reading and listening never need one.' : 'Sign in to see your groups.'}</T></View>
    <NotYet />
    <View style={{ gap: 16 }}>{up ? <Field label="Name" value={name} onChangeText={setName} editable={accountsOn} autoCapitalize="words" autoComplete="name" maxLength={30} /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} editable={accountsOn} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" />
      <Field label="Password" value={pass} onChangeText={setPass} editable={accountsOn} secureTextEntry autoCapitalize="none" autoComplete={up ? 'new-password' : 'current-password'} onSubmitEditing={send} />
      {error ? <T tone="error" accessibilityLiveRegion="polite">{error}</T> : null}{note ? <T tone="gold" accessibilityLiveRegion="polite">{note}</T> : null}
      <Button title={up ? 'Create account' : 'Sign in'} onPress={send} busy={busy} disabled={!accountsOn} style={{ minHeight: 54, borderRadius: 12 }} /></View>
    <View style={{ alignItems: 'center', gap: 18, paddingTop: 24 }}><TextLink title={up ? 'I already have an account' : 'Create an account'} onPress={() => { setUp(!up); setError(''); setNote(''); }} />{!up && accountsOn ? <TextLink title="Forgot your password?" onPress={() => (/^\S+@\S+\.\S+$/.test(email.trim()) ? void run(async () => { await forgot(email); setNote('If there is an account with that email, a link to choose a new password is on its way.'); }) : setError('Enter your email first.'))} /> : null}</View>
  </View>;
}
function Fresh() { const [pass, setPass] = useState(''); const [error, setError] = useState(''); return <View style={{ gap: 16, paddingTop: 20 }}><T v="title">Choose a new password</T><Field label="New password" value={pass} onChangeText={setPass} secureTextEntry autoComplete="new-password" />{error ? <T tone="error">{error}</T> : null}<Button title="Save password" onPress={() => (pass.length < 8 ? setError('Choose a password of at least 8 characters.') : void newPassword(pass).catch((e: Error) => setError(e.message)))} /></View>; }
function Mine() {
  const me = useAccount((s) => s.me)!; const router = useRouter(); const [name, setName] = useState(me.name); const [note, setNote] = useState(''); const [sure, setSure] = useState(false); const [busy, setBusy] = useState(false);
  return <View style={{ paddingTop: 12 }}><T tone="soft">Signed in as {me.email}</T><View style={{ height: 20 }} /><Field label="Name your groups see" value={name} onChangeText={setName} maxLength={30} />{name.trim() && name.trim() !== me.name ? <Button title="Save name" style={{ marginTop: 12 }} onPress={() => void rename(name).then(() => setNote('Saved.')).catch((e: Error) => setNote(e.message))} /> : null}{note ? <T tone="soft" style={{ marginTop: 10 }}>{note}</T> : null}
    <View style={{ marginTop: 26 }}><Row icon="people" title="Memorisation groups" onPress={() => router.push('/groups')} /><Row title="Sign out" onPress={() => void signOut()} /><Row title="Delete account" sub="Removes your account, groups you lead and everything you shared" onPress={() => setSure(true)} last /></View>
    <Sheet open={sure} onClose={() => setSure(false)} title="Delete your account?"><T tone="soft">Your account, every group you lead and all your check-ins will be erased for good. What is on this device, such as bookmarks and memorisation, stays.</T><Button kind="danger" busy={busy} title="Delete account for good" style={{ marginTop: 18 }} onPress={() => { setBusy(true); deleteAccount().then(() => { setSure(false); router.replace('/'); }).catch((e: Error) => { setNote(e.message); setSure(false); }).finally(() => setBusy(false)); }} /></Sheet></View>;
}
