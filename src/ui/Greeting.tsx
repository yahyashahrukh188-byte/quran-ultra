import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTheme } from '../design/theme';
import { useSettings } from '../state/settings';
import { Button, T, Tap, TextLink, styles, tick } from './kit';
import type { Bag } from '../design/look';
import { GREETINGS } from '../design/parts';
import { El } from '../widgets/Box';
import { Sheet } from './Sheet';
export function NameSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th = useTheme(); const name = useSettings((s) => s.name); const [v, setV] = useState(name); const save = () => { tick(); useSettings.getState().set({ name: v.trim().slice(0, 30) }); onClose(); };
  return <Sheet open={open} onClose={onClose} title="What should we call you?"><TextInput autoFocus value={v} onChangeText={setV} placeholder="Your name" placeholderTextColor={th.faint} style={styles(th).field} accessibilityLabel="Your name" autoCapitalize="words" returnKeyType="done" onSubmitEditing={save} maxLength={30} /><T v="meta" tone="faint" style={{ marginVertical: 12 }}>Only used to greet you. It stays on this device.</T><Button title="Save" onPress={save} /></Sheet>;
}
const LIFT = { textShadow: '0px 1px 14px rgba(6,18,40,0.40)' } as object;
export function Greeting({ p = {} }: { p?: Bag }) {
  const th = useTheme(); const name = useSettings((s) => s.name); const [open, setOpen] = useState(false);
  const say = GREETINGS[p.say as string]; const size = (p.size as number) ?? 34; const mid = p.al === 'center'; return <View style={mid ? { alignItems: 'center' } : undefined}>{p.salam === false ? null : <El id="salam"><T v="arabic" tone="gold" accessibilityLabel={say ? say[1] : 'As-salamu alaykum'} style={{ fontSize: size, lineHeight: size * 1.94, textAlign: mid ? 'center' : 'left', ...(th.dark ? LIFT : {}) }}>{say ? say[0] : 'ٱلسَّلَامُ عَلَيۡكُمۡ'}</T></El>}
    {p.name === false ? null : <El id="name">{name ? <Tap onPress={() => setOpen(true)} accessibilityLabel={`${name}. Change your name`} style={{ alignSelf: mid ? 'center' : 'flex-start' }}><T v="display" style={th.dark ? LIFT : undefined}>{name}</T></Tap> : <View style={{ alignItems: mid ? 'center' : 'flex-start', gap: 6 }}><T v="title">Peace be upon you</T><TextLink title="Add your name" onPress={() => setOpen(true)} /></View>}</El>}<NameSheet open={open} onClose={() => setOpen(false)} /></View>;
}
