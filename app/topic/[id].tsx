import { useLocalSearchParams } from 'expo-router';
import { useRouter } from '../../src/ui/go';
import { indexOfKey } from '../../src/data/quran';
import { TOPICS } from '../../src/data/topics';
import { Atmosphere } from '../../src/design/Atmosphere';
import { Page, T } from '../../src/ui/kit';
import { AyahCard } from '../ayah';
export default function Topic() { const { id } = useLocalSearchParams<{ id: string }>(); const t = TOPICS.find((x) => x.id === id) ?? TOPICS[0]; const router = useRouter(); return <Page back refSpace={40} atmosphere={<Atmosphere scene="marble" veil={0.35} height={380} light={[0.25, 0.1]} density={0.5} />}><T v="display">{t.title}</T><T tone="soft" style={{ marginTop: 6, marginBottom: 14 }}>{t.line}</T>{t.refs.map((r) => { const i = indexOfKey(r)!; return <AyahCard key={r} ayah={i} onPress={() => router.push(`/ayah?i=${i}`)} />; })}<T v="meta" tone="faint" style={{ marginTop: 20 }}>A starting point, chosen by hand. The Quran returns to this theme in many more places; Search by meaning will find them.</T></Page>; }
