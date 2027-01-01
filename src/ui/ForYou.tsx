import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { likeReciter, play, playFrom } from '../audio/player';
import { samePerson, type ForYou, type Pick } from '../audio/foryou';
import { LIKE } from '../audio/liking';
import { useForYou } from '../audio/useForYou';
import { SURAHS } from '../data/quran';
import { useUpNext } from '../home/useUpNext';
import type { Next } from '../home/upnext';
import { useTheme } from '../design/theme';
import { Icon } from './Icon';
import { T, Tap, pane, tick } from './kit';
/** Their own reciter stays theirs. Trying someone new does not change the voice of the whole app. */
function usePick(f: ForYou | null) { const router = useRouter(); return (p: Pick) => { tick(); const at = SURAHS[p.surah - 1].first; if (f && samePerson(p.reciter.name, f.who.name)) void playFrom(p.reciter.id, at); else { likeReciter(p.reciter.id, LIKE.played); void play(at, { reciter: p.reciter.id }); } router.push('/player'); }; }
const say = (p: Pick) => `Play ${SURAHS[p.surah - 1].name}, ${p.reciter.name}. ${p.why}`; const title = (f: ForYou) => (f.sure ? `Because you like ${f.who.name}` : `From ${f.who.name}`);
/** On Home: three things worth hearing now. */
export function ForYouCard({ studio }: { studio?: boolean }) {
  const th = useTheme(); const router = useRouter(); const f = useForYou(studio); const pick = usePick(f); const next = useUpNext(); if (!f?.picks.length && !next.length) return null; const go = (n: Next) => { tick(); if (n.play) { void playFrom(n.play.reciter, n.play.ayah); router.push('/player'); } else router.push(n.to!); };
  return <View style={{ ...pane(th), paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 }}><T v="heading">{next.length ? 'Up next' : 'For you'}</T>
    {next.map((n, i) => <Tap key={n.id} scale={0.985} onPress={() => go(n)} accessibilityLabel={`${n.title}. ${n.why}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, borderTopWidth: i ? 1 : 0, borderTopColor: th.line }}><View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: i ? th.wash : th.greenWash, alignItems: 'center', justifyContent: 'center' }}><Icon name={n.icon} size={19} color={i ? th.gold : th.green} filled={n.icon === 'play'} /></View><View style={{ flex: 1, paddingVertical: 10 }}><T v="strong">{n.title}</T><T v="meta" tone="soft">{n.why}</T></View></Tap>)}
    {f?.picks.length ? <T tone="soft" style={{ marginTop: next.length ? 18 : 2, marginBottom: 6 }}>{title(f)}</T> : null}
    {(f?.picks ?? []).slice(0, next.length ? 2 : 3).map((p, i) => <Tap key={`${p.reciter.id}/${p.surah}`} scale={0.985} onPress={() => pick(p)} accessibilityLabel={say(p)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, borderTopWidth: i ? 1 : 0, borderTopColor: th.line }}><View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: th.greenWash, alignItems: 'center', justifyContent: 'center' }}><Icon name="play" size={18} color={th.green} filled /></View><View style={{ flex: 1, paddingVertical: 10 }}><T v="strong" numberOfLines={1}>{SURAHS[p.surah - 1].name}{p.reciter.id === f!.who.id || samePerson(p.reciter.name, f!.who.name) ? '' : `, ${p.reciter.name}`}</T><T v="meta" tone="soft">{p.why}</T></View></Tap>)}</View>;
}
/** On Listen: all of them, side by side. */
export function Suggestions({ pad }: { pad: number }) {
  const th = useTheme(); const f = useForYou(); const pick = usePick(f); if (!f?.picks.length) return null;
  return <View style={{ paddingTop: 14, paddingBottom: 10 }}><T v="heading">For you</T><T v="meta" tone="soft" style={{ marginBottom: 12 }}>{title(f)}</T><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -pad }} contentContainerStyle={{ paddingHorizontal: pad, gap: 12 }}>
    {f.picks.map((p) => <Tap key={`${p.reciter.id}/${p.surah}`} scale={0.97} onPress={() => pick(p)} accessibilityLabel={say(p)} style={{ ...pane(th), width: 184, padding: 16, justifyContent: 'space-between', minHeight: 168 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Icon name="play" size={20} color={th.green} filled /><T v="arabic" tone="gold" style={{ fontSize: 23, lineHeight: 46 }}>{SURAHS[p.surah - 1].ar}</T></View><View><T v="strong" numberOfLines={1}>{SURAHS[p.surah - 1].name}</T><T v="meta" tone="soft" numberOfLines={1}>{p.reciter.name}</T><T v="meta" tone="gold" numberOfLines={2} style={{ marginTop: 4 }}>{p.why}</T></View></Tap>)}</ScrollView></View>;
}
