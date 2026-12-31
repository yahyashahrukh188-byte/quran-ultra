import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTheme } from '../design/theme';
import { useSettings } from '../state/settings';
import { Button, T, Tap, styles, tick } from './kit';
import { Sheet } from './Sheet';
export function NameSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const th = useTheme(); const name = useSettings((s) => s.name); const [v, setV] = useState(name); const save = () => { tick(); useSettings.getState().set({ name: v.trim().slice(0, 30) }); onClose(); };
  return <Sheet open={open} onClose={onClose} title="What should we call you?"><TextInput autoFocus value={v} onChangeText={setV} placeholder="Your name" placeholderTextColor={th.faint} style={styles(th).field} accessibilityLabel="Your name" autoCapitalize="words" returnKeyType="done" onSubmitEditing={save} maxLength={30} /><T v="meta" tone="faint" style={{ marginVertical: 12 }}>Only used to greet you. It stays on this device.</T><Button title="Save" onPress={save} /></Sheet>;
}
export function Greeting() {
  const name = useSettings((s) => s.name); const [open, setOpen] = useState(false);
  return <View><Tap onPress={() => setOpen(true)} accessibilityLabel={name ? `As-salamu alaykum, ${name}. Change your name` : 'As-salamu alaykum. Add your name'} style={{ alignSelf: 'flex-start' }}><T v="display">{name ? `Salam, ${name}` : 'As-salamu alaykum'}</T></Tap><NameSheet open={open} onClose={() => setOpen(false)} /></View>;
}
