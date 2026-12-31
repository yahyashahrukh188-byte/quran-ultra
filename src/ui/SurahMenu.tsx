import { useRouter } from 'expo-router';
import { deleteSurah, downloadSurah, keyFor, useDownloads } from '../audio/downloads';
import { enqueue, playFrom, useListening } from '../audio/player';
import { SURAHS } from '../data/quran';
import { Row } from './kit';
import { Sheet } from './Sheet';

/** What can be done with one surah in one voice. */
export function SurahMenu({ n, reciter, onClose }: { n: number | null; reciter: string; onClose: () => void }) {
  const router = useRouter(); const size = useDownloads((s) => (n ? s.done[keyFor(reciter, n)] : 0)); const lists = useListening((s) => s.playlists); const then = (f: () => void) => () => { f(); onClose(); };
  return <Sheet open={n !== null} onClose={onClose} title={n ? SURAHS[n - 1].name : ''}>{n ? <>
    <Row icon="play" title="Play" onPress={then(() => { void playFrom(reciter, SURAHS[n - 1].first); router.push('/player'); })} /><Row icon="queue" title="Play after this" onPress={then(() => enqueue({ reciter, surah: n }))} /><Row icon="book" title="Read it" onPress={then(() => router.push(`/read?ayah=${SURAHS[n - 1].first}`))} />
    {size ? <Row icon="trash" title="Remove from this device" sub={`${(size / 1e6).toFixed(1)} MB`} onPress={then(() => deleteSurah(reciter, n))} last={!lists.length} /> : <Row icon="download" title="Save for offline" onPress={then(() => void downloadSurah(reciter, n))} last={!lists.length} />}
    {lists.map((p, i) => <Row key={p.id} icon="plus" title={`Add to ${p.name}`} last={i === lists.length - 1} onPress={then(() => useListening.getState().addTo(p.id, { reciter, surah: n }))} />)}</> : null}</Sheet>;
}
