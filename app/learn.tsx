import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useRouter } from '../src/ui/go';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { play, usePlayer } from '../src/audio/player';
import { findReciter } from '../src/audio/catalogue';
import { refOf, surahOf, wordCount, wordsOf } from '../src/data/quran';
import { Atmosphere } from '../src/design/Atmosphere';
import { F, edge, useTheme } from '../src/design/theme';
import type { Kind, View as Lesson } from '../src/hifz/coach';
import { mistakes } from '../src/hifz/mistakes';
import { useCoach } from '../src/hifz/useCoach';
import { QuranText } from '../src/reader/QuranText';
import { SurahPicker } from '../src/reader/SurahPicker';
import { Orb } from '../src/recite/Orb';
import { Recited } from '../src/recite/Recited';
import { reciteEngine } from '../src/recite/engine';
import { slipText } from '../src/recite/types';
import { isKnown, useHifz } from '../src/state/hifz';
import { today, useLibrary } from '../src/state/library';
import { useSettings } from '../src/state/settings';
import { addDays, isDue, sitting } from '../src/hifz/schedule';
import { pane, Button, Glass, Page, Row, Stepper, T, Tap, TextLink, Toggle } from '../src/ui/kit';
import { Flash } from '../src/ui/Flash';
import { Icon } from '../src/ui/Icon';
import { SlipFeel } from '../src/ui/SlipFeel';
import { spanName } from './(tabs)/hifz';

/** The passage asked for, or else what is due, or else a few ayahs from where the reader is. */
function begin(q: { from?: string; to?: string }): [number, number] {
  if (q.from !== undefined) { const f = Number(q.from); return [f, q.to !== undefined ? Number(q.to) : f]; } const due = useHifz.getState().portions.find((p) => isDue(p, today())); if (due) return [due.from, due.to];
  const a = useLibrary.getState().lastRead?.ayah ?? 6221; const s = surahOf(a); return [a, sitting(a, s.first + s.count - 1, wordCount)];
}
const SAY: Record<Kind, [string, string]> = { hear: ['Listen', ''], read: ['Your turn', 'Repeat it, looking at the words'], recall: ['Your turn, from memory', 'The words appear as you say them'], join: ['Now join them', 'From memory, with the ayahs before'], whole: ['All of it, from memory', 'Take your time'] };
export default function Learn() {
  const q = useLocalSearchParams<{ from?: string; to?: string }>(); const router = useRouter(); const [[from, to], setSpan] = useState(() => begin(q)); const [times, setTimes] = useState(2); const [choosing, setChoosing] = useState(false);
  const th = useTheme(); const ins = useSafeAreaInsets(); const { width } = useWindowDimensions(); const pad = edge(width, 900); const size = Math.round(useSettings((s) => s.arabicSize) * 1.08); const level = useSharedValue(0); const s = surahOf(from);
  const known = useHifz((h) => { const p = h.portions.find((x) => x.id === `${from}-${to}`); return !!p && isKnown(p); }); const { view: v, coach, start } = useCoach(from, to, known, times, level); const words = usePlayer((p) => p.words); const ayah = usePlayer((p) => p.ayah); const loading = usePlayer((p) => p.loading); const voice = useSettings((x) => x.reciter);
  useEffect(() => { reciteEngine.warm?.(); activateKeepAwakeAsync('lesson').catch(() => {}); return () => { deactivateKeepAwake('lesson').catch(() => {}); }; }, []);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null); const tops = useRef<Record<number, number>>({}); const on = v.phase === 'hear' ? ayah : v.track?.here?.ayah; useEffect(() => { if (on != null && tops.current[on] !== undefined) scroll.current?.scrollTo({ y: Math.max(0, tops.current[on] - 110), animated: true }); }, [on]); const key = v.step ? `${v.step.kind}${v.step.from}` : ''; useEffect(() => { tops.current = {}; scroll.current?.scrollTo({ y: 0, animated: false }); }, [key]);
  const idle = v.phase === 'idle' || v.phase === 'loading'; const done = v.phase === 'done'; const step = v.step; const portion = useHifz((h) => h.portions.find((x) => x.id === `${from}-${to}`)); const more = useHifz((h) => h.portions.find((p) => isDue(p, today()) && p.id !== `${from}-${to}`)); let count = 0; for (let a = from; a <= to; a++) count += wordCount(a);
  const takes = useHifz((h) => h.takes); const before = useMemo(() => mistakes(takes).filter((m) => m.ayah >= from && m.ayah <= to), [takes, from, to]); const watch = useMemo(() => new Set([...before.map((m) => `${m.ayah}:${m.word}`), ...Object.keys(v.slipped)]), [before, v.slipped]); const care = Object.entries(v.slipped).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => { const [a, w] = k.split(':').map(Number); return { a, w, n }; }); const waits = useSettings((x) => x.lessonWaits); const set = useSettings((x) => x.set); const [options, setOptions] = useState(false); const [tried, setTried] = useState(0);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/hifz'));
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}><Page back scroll={false} title={idle ? 'Learn with me' : spanName(from, to)} atmosphere={<Atmosphere scene="arches" veil={0.5} light={[0.5, 0.95]} reach={v.phase === 'turn' ? 0.8 : 0.45} density={0.35} pattern={0.5} />}>
      {idle || done ? null : <View accessibilityLabel={`${v.learned.length} of ${coach.list.length} parts learned`} style={{ flexDirection: 'row', gap: 4, paddingHorizontal: pad, paddingTop: 4, paddingBottom: 12 }}>{coach.list.map((p) => { const ok = v.learned.some((x) => x[0] === p[0]); const now = !!step && step.from <= p[1] && step.to >= p[0]; return <View key={p[0]} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: ok ? th.gold : now ? th.green : th.line }} />; })}</View>}
      <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: pad, paddingTop: 8, paddingBottom: ins.bottom + 260 }} showsVerticalScrollIndicator={false}>
        {idle ? <><T v="display" style={{ marginTop: 8 }}>{spanName(from, to)}</T><T tone="soft" style={{ marginTop: 10 }}>{known ? 'You have learned this. Recite it from memory, and only what slips is taught again.' : 'Press start and put the phone down. You hear a few words, repeat them, then say them from memory. If you get stuck it shows the next word. If you slip, you hear it again.'}</T>
          <View style={{ marginTop: 20 }}><Row title={s.name} sub="Change surah" onPress={() => setChoosing(true)} /><Row title="From ayah" right={<Stepper label="From ayah" value={refOf(from).ayah} min={1} max={s.count} onChange={(n) => { const f = s.first + n - 1; setSpan([f, Math.max(f, to)]); }} />} /><Row title="To ayah" right={<Stepper label="To ayah" value={refOf(to).ayah} min={refOf(from).ayah} max={s.count} onChange={(n) => setSpan([from, s.first + n - 1])} />} />{options ? <><Row title="Hear each part" sub={findReciter(voice).name} right={<Stepper label="Times to hear each part" value={times} min={1} max={10} onChange={setTimes} format={(x) => `${x}×`} />} /><Row title="Stop at a mistake" sub="It waits until you say the word right, like a teacher" right={<Toggle label="Stop at a mistake" on={waits} onChange={(x) => set({ lessonWaits: x })} />} last /></> : null}</View>
          {before.length ? <T v="meta" tone="gold" style={{ marginTop: 14 }}>{`You have missed ${before.length === 1 ? 'one word' : `${before.length} words`} here before. ${before.length === 1 ? 'It is' : 'They are'} underlined while you practise.`}</T> : null}
          {options ? <SlipFeel onTry={() => setTried((n) => n + 1)} /> : null}
          {count > 90 ? <T v="meta" tone="gold" style={{ marginTop: 14 }}>{`${count} words is a lot for one sitting. A shorter passage stays with you better.`}</T> : null}
          {more ? <Row icon="repeat" title={spanName(more.from, more.to)} sub="Due for review today" onPress={() => setSpan([more.from, more.to])} last /> : null}
          <View style={{ marginTop: 18, flexDirection: 'row', gap: 26 }}>{options ? null : <TextLink title="Options" onPress={() => setOptions(true)} />}<TextLink title="My progress" onPress={() => router.push('/hifz')} /></View>
          <View style={{ marginTop: 18, display: options ? 'flex' : 'none' }}><TextLink title="Practise by hand instead" onPress={() => { useHifz.getState().addPortion(from, to); router.push(`/hifz-session/${from}-${to}`); }} /></View>
          <T v="meta" tone="faint" style={{ marginTop: 18 }}>Your voice is understood on this device and is never sent anywhere or saved. The first time, it downloads about 40 MB. It can mishear, and does not replace a teacher.</T></>
          : done ? <View style={{ paddingTop: 4 }}><T v="display">{v.grade === 'fluent' ? 'You know it' : v.grade === 'hesitant' ? 'Nearly there' : 'A good start'}</T><T tone="soft" style={{ marginTop: 8 }}>{v.grade === 'fluent' ? (v.track?.slips.some((x) => x.sure) ? 'You remembered every word. The marked ones may need clearer pronunciation.' : 'You recited all of it without help.') : v.grade === 'hesitant' ? 'You reached the end, with a few places still settling.' : 'It needs another sitting, and that is how it stays.'}{portion ? ` It comes back ${portion.due <= addDays(today(), 1) ? 'tomorrow' : `in ${portion.interval} days`}.` : ''}</T>{v.weak.length ? <T style={{ marginTop: 14, marginBottom: 6 }}>{`Give extra care to ${v.weak.length === 1 ? 'ayah' : 'ayahs'} ${v.weak.map((a) => refOf(a).ayah).sort((a, b) => a - b).join(', ')}.`}</T> : null}{care.length ? <View style={{ marginTop: 20 }}><T v="strong">Words to go over</T><T v="meta" tone="soft" style={{ marginTop: 2, marginBottom: 10 }}>These slipped during the lesson. Touch one to hear its ayah.</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, direction: 'rtl' } as object}>{care.map(({ a, w, n }) => <Tap key={`${a}:${w}`} onPress={() => void play(a, { from: a, to: a, steady: true })} accessibilityLabel={`Ayah ${refOf(a).ayah}, slipped ${n === 1 ? 'once' : `${n} times`}. Hear the ayah`} style={{ ...pane(th, 16), paddingHorizontal: 16, paddingTop: 2, paddingBottom: 8, alignItems: 'center' }}><Text accessibilityLanguage="ar" style={{ fontFamily: F.quran, fontSize: 27, lineHeight: 52, color: th.quran }}>{wordsOf(a)[w]}</Text><T v="meta" tone="soft">{`Ayah ${refOf(a).ayah}${n > 1 ? `, ${n} times` : ''}`}</T></Tap>)}</View></View> : null}{v.track ? <View style={{ marginTop: 18 }}><Recited track={v.track} beat={v.beat} show="all" size={size} live={false} /></View> : null}</View>
            : step?.kind === 'hear' ? <View>{Array.from({ length: step.to - step.from + 1 }, (_, i) => step.from + i).map((a) => <View key={a} onLayout={(e) => { tops.current[a] = e.nativeEvent.layout.y; }}><QuranText ayah={a} size={size} words={ayah === a ? words : null} style={{ marginBottom: size * 0.4 }} /></View>)}</View>
              : v.track ? <Recited track={v.track} beat={v.beat} watch={watch} show={step?.kind === 'read' ? 'faint' : v.phase === 'after' ? 'all' : 'heard'} size={size} live={v.phase === 'turn'} onTop={(a, y) => { tops.current[a] = y; }} /> : null}
      </ScrollView></Page>
      <Flash on={tried} /><Flash on={v.phase === 'turn' && v.last ? v.last.id : null} />
      <SurahPicker open={choosing} onClose={() => setChoosing(false)} current={s.n} onPick={(f) => { const x = surahOf(f); setSpan([f, sitting(f, x.first + x.count - 1, wordCount)]); }} />
      <Glass radius={24} style={{ position: 'absolute', left: Math.max(12, (width - 560) / 2), bottom: Math.max(ins.bottom, 12), width: Math.min(560, width - 24) }}><View style={{ padding: 16, gap: 12 }}>
        {v.error && v.phase !== 'error' ? <T tone="error">{v.error}</T> : null}
        {v.phase === 'idle' ? <Button title={known ? 'Start reciting' : 'Start the lesson'} icon="mic" onPress={start} disabled={!reciteEngine.available} />
          : v.phase === 'loading' ? <View style={{ gap: 10 }}><T center tone="soft">{v.pct > 0 && v.pct < 1 ? `Getting ready for the first time, ${Math.round(v.pct * 100)}%` : 'Getting ready'}</T><View style={{ height: 2, backgroundColor: th.line }}><View style={{ height: 2, width: `${v.pct * 100}%`, backgroundColor: th.gold }} /></View></View>
            : done ? <View style={{ flexDirection: 'row', gap: 10 }}><Button kind={more ? 'quiet' : 'primary'} title="Done" style={{ flex: 1 }} onPress={back} />{more ? <Button title="Next portion" style={{ flex: 1 }} onPress={() => router.replace(`/learn?from=${more.from}&to=${more.to}`)} /> : null}</View>
              : <Panel v={v} level={level} loading={loading} nudge={(n) => coach.nudge(n)} times={times} />}
        {!reciteEngine.available ? <T v="meta" tone="soft" center>Listening is off on this preview page. It works in the web app.</T> : null}
      </View></Glass>
    </View>
  );
}
function Panel({ v, level, loading, nudge, times }: { v: Lesson; level: ReturnType<typeof useSharedValue<number>>; loading: boolean; nudge: (n: 'skip' | 'hint' | 'again' | 'done' | 'go') => void; times: number }) {
  const [heard, setHeard] = useState(false); useEffect(() => { if (v.phase === 'hear' && !loading) setHeard(true); if (v.phase !== 'hear') setHeard(false); }, [v.phase, loading]);
  const th = useTheme(); const k = v.step?.kind ?? 'hear'; const RED = th.dark ? '#FF7A6B' : '#C4271A'; const Small = ({ title, n }: { title: string; n: Parameters<typeof nudge>[0] }) => <Tap onPress={() => nudge(n)} accessibilityLabel={title} style={{ width: 92, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><T v="label" tone="soft" center>{title}</T></Tap>;
  if (v.phase === 'error' || v.phase === 'paused') return <View style={{ gap: 12 }}><T v="strong" center>{v.phase === 'paused' ? 'Paused. No voice was heard' : v.error}</T><View style={{ flexDirection: 'row', gap: 10 }}><Button kind="quiet" title="Skip" style={{ flex: 1 }} onPress={() => nudge('skip')} /><Button title={v.phase === 'paused' ? 'Carry on' : 'Try again'} style={{ flex: 1 }} onPress={() => nudge('go')} /></View></View>;
  const missed = v.track?.wrong.length ?? 0; const slip = v.last && v.track?.slips.some((x) => x.id === v.last!.id) ? v.last : null;
  const [head, sub] = v.phase === 'after' ? (v.good ? [k === 'read' ? 'Good. Now from memory' : 'Well done', ''] : [missed ? (missed === 1 ? 'One place slipped' : `${missed} places slipped`) : 'Not quite yet', 'Listen once more, then try again']) : v.phase === 'hear' ? [loading && !heard ? 'Loading the recitation' : v.tries ? 'Listen once more' : 'Listen', times > 1 ? `You hear it ${times} times` : 'Then it is your turn'] : v.phase === 'open' ? ['Get ready', 'Begin after the bell'] : v.phase === 'check' ? ['One moment', ''] : v.gate ? [v.gate.words > 1 ? `${v.gate.words} words were passed over` : slipText(v.gate.error), 'Go back a word or two and say it again'] : slip ? [slip.words > 1 ? `${slip.words} words were passed over` : slipText(slip.error), 'Say it again, or carry on'] : v.phase === 'turn' && v.noisy ? [SAY[k][0], 'It is loud here. Hold the phone close to your mouth'] : SAY[k];
  return <View style={{ alignItems: 'center', gap: 10 }}><View style={{ minHeight: 44, justifyContent: 'center' }}><T v="strong" center style={{ fontSize: 17, ...((slip || v.gate) && v.phase === 'turn' ? { color: RED } : v.phase === 'after' && v.good ? { color: th.gold } : {}) }} accessibilityLiveRegion="polite">{head}</T>{sub ? <T v="meta" tone="soft" center>{sub}</T> : null}</View>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' }}>
      {v.phase === 'turn' && v.gate ? <Small title="Carry on" n="go" /> : v.phase === 'turn' ? <Small title={k === 'read' ? 'Start again' : 'Show a word'} n={k === 'read' ? 'again' : 'hint'} /> : <View style={{ width: 92 }} />}
      {v.phase === 'turn' ? <Tap onPress={() => nudge('done')} accessibilityLabel="I have finished" style={{ width: 74, height: 74, alignItems: 'center', justifyContent: 'center' }}><Orb level={level} /><View><Icon name="mic" size={26} color={th.onGold} /></View></Tap> : <View style={{ width: 74, height: 74, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: th.greenWash, alignItems: 'center', justifyContent: 'center' }}><Icon name={v.phase === 'after' ? (v.good ? 'check' : 'listen') : v.phase === 'hear' ? 'listen' : 'mic'} size={26} color={v.phase === 'after' && v.good ? th.gold : th.green} /></View></View>}
      {v.phase === 'turn' ? <Small title="Skip" n="skip" /> : v.phase === 'hear' ? <Small title="I’m ready" n="skip" /> : v.phase === 'after' && !v.good ? <Small title="Go on" n="go" /> : <View style={{ width: 92 }} />}
    </View></View>;
}
