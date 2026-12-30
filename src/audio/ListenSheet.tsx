import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { SURAHS } from '../data/quran';
import { useSettings } from '../state/settings';
import { Choice, Row, T, Toggle } from '../ui/kit';
import { Sheet } from '../ui/Sheet';
import { findReciter } from './catalogue';
import { downloadSurah, keyFor, useDownloads } from './downloads';
import { setGap, setRate, sleepIn, usePlayer } from './player';

export const RATES = [0.5, 0.75, 0.9, 1, 1.15, 1.25, 1.5, 2];
export const GAPS = [{ key: 0, label: 'Off' }, { key: 0.75, label: 'Short' }, { key: 1.2, label: 'As long as the ayah' }, { key: 2, label: 'Twice as long' }];
export function ListenSheet({ open, onClose, onQueue }: { open: boolean; onClose: () => void; onQueue?: () => void }) {
  const set = useSettings(); const router = useRouter(); const surah = usePlayer((s) => s.surah); const reciter = usePlayer((s) => s.surah ? s.reciter : null) ?? set.reciter; const sleepAt = usePlayer((s) => s.sleepAt); const atEnd = usePlayer((s) => s.sleepAtEnd); const up = usePlayer((s) => s.upNext); const dl = useDownloads(); const k = surah ? keyFor(reciter, surah) : ''; const left = sleepAt ? (sleepAt - Date.now()) / 60000 : 0;
  return (
    <Sheet open={open} onClose={onClose} title="Listening">
      <Row title={findReciter(reciter).name} sub="Change reciter" icon="listen" onPress={() => { onClose(); router.push('/reciters'); }} />
      <T v="label" tone="soft" style={{ marginBottom: 10, marginTop: 16 }}>Speed</T><Choice items={RATES.map((x) => ({ key: x, label: `${x}×` }))} value={set.rate} onChange={setRate} />
      <T v="label" tone="soft" style={{ marginTop: 22 }}>Repeat after the reciter</T><T v="meta" tone="faint" style={{ marginBottom: 10, marginTop: 2 }}>Waits after each ayah so you can recite it too</T><Choice items={GAPS} value={set.gap} onChange={setGap} />
      <T v="label" tone="soft" style={{ marginBottom: 10, marginTop: 22 }}>Sleep timer</T><Choice<string> items={[{ key: 'off', label: 'Off' }, { key: '10', label: '10 min' }, { key: '20', label: '20 min' }, { key: '30', label: '30 min' }, { key: '60', label: '1 hour' }, { key: 'surah', label: 'End of surah' }]} value={atEnd ? 'surah' : sleepAt ? String([10, 20, 30, 60].reduce((a, b) => (Math.abs(b - left) < Math.abs(a - left) ? b : a))) : 'off'} onChange={(v) => sleepIn(v === 'off' ? null : v === 'surah' ? 'surah' : Number(v))} />
      <View style={{ height: 14 }} /><Row title="Go on to the next surah" right={<Toggle label="Go on to the next surah" on={set.continuous} onChange={(continuous) => set.set({ continuous })} />} />
      <Row title="Show translation" right={<Toggle label="Show translation" on={set.showTranslation} onChange={(showTranslation) => set.set({ showTranslation })} />} last={!surah} />
      {surah && onQueue ? <Row icon="queue" title="Up next" sub={up.length ? up.map((u) => SURAHS[u.surah - 1].name).slice(0, 3).join(', ') : set.continuous && surah < 114 ? SURAHS[surah].name : 'Nothing'} onPress={onQueue} /> : null}
      {surah ? <Row icon={dl.done[k] ? 'check' : 'download'} title={dl.done[k] ? 'On this device' : dl.progress[k] !== undefined ? `Downloading, ${Math.round(dl.progress[k] * 100)}%` : 'Keep this surah for offline'} sub={dl.failed[k] ?? (dl.done[k] ? undefined : 'Optional. Everything streams without downloading')} onPress={dl.done[k] || dl.progress[k] !== undefined ? undefined : () => void downloadSurah(reciter, surah)} last /> : null}
    </Sheet>
  );
}
