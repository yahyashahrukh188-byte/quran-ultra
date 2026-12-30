import { useEffect, useState } from 'react';
import { Linking, Platform, TextInput, View } from 'react-native';
import { useTheme } from '../design/theme';
import { useSettings } from '../state/settings';
import { Icon } from '../ui/Icon';
import { Button, Row, T, TextLink, styles } from '../ui/kit';
import { PREVIEW } from '../data/quranCom';
import { MODELS } from './claude';
import { clearKey, readKey, saveKey } from './key';
export function AiSettings({ onChange }: { onChange?: () => void }) {
  const th = useTheme(); const [have, setHave] = useState(false); const [v, setV] = useState(''); const model = useSettings((s) => s.aiModel); const set = useSettings((s) => s.set); useEffect(() => { void readKey().then((k) => setHave(!!k)); }, []);
  if (PREVIEW) return <T tone="soft">Full answers with Claude work in the installed app, where your key is kept in the phone’s keychain. Do not enter a key on this preview page. Here, Study finds the ayahs closest to your question.</T>;
  return <View>
    {have ? <><Row title="Claude is connected" sub={Platform.OS === 'web' ? 'Your key is forgotten when this page closes' : 'Your key is in this phone’s keychain'} right={<Icon name="check" size={19} color={th.gold} />} last /><T v="label" tone="soft" style={{ marginTop: 14 }}>Model</T>{MODELS.map((m, i) => <Row key={m.id} title={m.name} sub={m.note} right={m.id === model ? <Icon name="check" size={18} color={th.gold} /> : <View />} onPress={() => set({ aiModel: m.id })} last={i === MODELS.length - 1} />)}<Button kind="danger" title="Disconnect and delete key" style={{ marginTop: 16 }} onPress={() => { void clearKey().then(() => { setHave(false); onChange?.(); }); }} /></>
      : <><T tone="soft">Full answers use Claude, by Anthropic, through your own API key. You pay Anthropic for what you use, usually a few cents for a question.</T><View style={{ marginVertical: 14 }}><TextLink title="Get a key from Anthropic" onPress={() => void Linking.openURL('https://platform.claude.com/settings/keys')} /></View><TextInput value={v} onChangeText={setV} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="API key" placeholderTextColor={th.faint} style={styles(th).field} accessibilityLabel="Anthropic API key" /><Button title="Connect" style={{ marginTop: 12 }} disabled={v.trim().length < 20} onPress={() => { void saveKey(v).then(() => { setV(''); setHave(true); onChange?.(); }); }} /></>}
    <T v="meta" tone="faint" style={{ marginTop: 18 }}>Your question, and the ayahs and tafsir it looks up, go to Anthropic. Your notes, bookmarks and recordings never do. Search, word roots, reading and memorisation work without this, and offline.</T></View>;
}
