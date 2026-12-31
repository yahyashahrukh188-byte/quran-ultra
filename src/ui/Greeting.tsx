import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTheme } from '../design/theme';
import { useSettings } from '../state/settings';
import { Button, T, Tap, TextLink, styles, tick } from './kit';
import { Sheet } from './Sheet';
export function NameSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th = useTheme(); const name = useSettings((s) => s.name); const [v, setV] = useState(name); const save = () => { tick(); useSettings.getState().set({ name: v.trim().slice(0, 30) }); onClose(); };
  return <Sheet open={open} onClose={onClose} title="What should we call you?"><TextInput autoFocus value={v} onChangeText={setV} placeholder="Your name" placeholderTextColor={th.faint} style={styles(th).field} accessibilityLabel="Your name" autoCapitalize="words" returnKeyType="done" onSubmitEditing={save} maxLength={30} /><T v="meta" tone="faint" style={{ marginVertical: 12 }}>Only used to greet you. It stays on this device.</T><Button title="Save" onPress={save} /></Sheet>;
}
const LIFT = { textShadow: '0px 1px 14px rgba(6,18,40,0.40)' } as object;
export function Greeting() {
  const th = useTheme(); const name = useSettings((s) => s.name); const [open, setOpen] = useState(false);
  return <View><T v="arabic" tone="soft" accessibilityLabel="As-salamu alaykum" style={{ fontSize: 22, lineHeight: 44, textAlign: 'left', ...(th.dark && th.scene !== 'plain' ? LIFT : {}) }}>ٱلسَّلَامُ عَلَيۡكُمۡ</T>
    {name ? <Tap onPress={() => setOpen(true)} accessibilityLabel={`${name}. Change your name`} style={{ alignSelf: 'flex-start' }}><T v="display" style={th.dark && th.scene !== 'plain' ? LIFT : undefined}>{name}</T></Tap> : <View style={{ alignItems: 'flex-start', gap: 6 }}><T v="title">Peace be upon you</T><TextLink title="Add your name" onPress={() => setOpen(true)} /></View>}<NameSheet open={open} onClose={() => setOpen(false)} /></View>;
}
