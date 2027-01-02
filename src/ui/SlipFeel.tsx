import { Platform, View } from 'react-native';
import { useSettings } from '../state/settings';
import { buzz, canBuzz, readyBuzz, slipSound } from './buzz';
import { Choice, Row, T, TextLink, Toggle } from './kit';
/** What happens at a mistake, with a way to try it. */
export function SlipFeel({ onTry }: { onTry?: () => void }) {
  const s = useSettings(); const feel = s.haptics ? s.slipFeel : 'off'; const test = () => { readyBuzz(); setTimeout(() => buzz(), 60); onTry?.(); };
  return <View style={{ paddingTop: 14 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}><T v="strong">When you make a mistake</T><TextLink title="Try it" onPress={test} /></View>
    {canBuzz ? <Choice<'strong' | 'gentle' | 'off'> items={[{ key: 'strong', label: 'Strong vibration' }, { key: 'gentle', label: 'Gentle' }, { key: 'off', label: 'No vibration' }]} value={feel} onChange={(k) => { s.set({ slipFeel: k, ...(k === 'off' ? {} : { haptics: true }) }); if (k !== 'off') test(); }} /> : <T v="meta" tone="soft">This browser does not let a page vibrate the phone, so you get a sound and a red flash.</T>}
    {Platform.OS === 'web' ? <Row title="Sound" sub="A double knock" right={<Toggle label="Sound at a mistake" on={slipSound()} onChange={(x) => s.set({ slipSound: x })} />} /> : null}</View>;
}
