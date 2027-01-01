import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { play, stop as stopAudio } from '../src/audio/player';
import { refOf, surahOf } from '../src/data/quran';
import { Atmosphere } from '../src/design/Atmosphere';
import { spring, useTheme, edge } from '../src/design/theme';
import { reciteEngine } from '../src/recite/engine';
import { ruleFor, type Slip } from '../src/recite/judge';
import { Orb } from '../src/recite/Orb';
import { Recited } from '../src/recite/Recited';
import { Pulse, Track } from '../src/recite/track';
import { slipText, type ReciteEvent } from '../src/recite/types';
import { takeOf, useHifz } from '../src/state/hifz';
import { useLibrary } from '../src/state/library';
import { useSettings } from '../src/state/settings';
import { SurahPicker } from '../src/reader/SurahPicker';
import { buzz, canBuzz, readyBuzz } from '../src/ui/buzz';
import { Button, Glass, IconButton, Page, Row, Stepper, T, Tap, Toggle } from '../src/ui/kit';
import { spanName } from './(tabs)/hifz';

export default function Recite() {
  const q = useLocalSearchParams<{ from?: string; to?: string; portion?: string; take?: string }>(); const router = useRouter(); const th = useTheme(); const ins = useSafeAreaInsets(); const { width } = useWindowDimensions(); const pad = edge(width, 980); const size = useSettings((s) => s.arabicSize);
  const old = useHifz((s) => s.takes.find((t) => t.id === q.take)); const begin = old?.from ?? (q.from !== undefined ? Number(q.from) : useLibrary.getState().lastRead?.ayah ?? 0); const [from, setFrom] = useState(begin); const [to, setTo] = useState(old?.to ?? (q.to !== undefined ? Number(q.to) : Math.min(surahOf(begin).first + surahOf(begin).count - 1, begin + 6)));
  const [state, setState] = useState<'idle' | 'loading' | 'on' | 'done'>(old ? 'done' : 'idle'); const [pct, setPct] = useState(0); const [error, setError] = useState(''); const [blind, setBlind] = useState(true); const [pron, setPron] = useState(true); const [picked, setPicked] = useState<Slip | null>(null); const [choosing, setChoosing] = useState(false); const [more, setMore] = useState(false);
  const fresh = (f: number, t: number) => new Track(f, t); const [beat, setBeat] = useState(0); const stir = () => setBeat((n) => n + 1); const trackRef = useRef<Track>(null!); trackRef.current ??= (() => { const t = fresh(from, to); if (old) t.slips = old.slips.map((s, i) => ({ id: `${i}`, ayah: s.ayah, word: s.word, words: s.words ?? 1, error: s.kind, confidence: null, sure: true })); return t; })();
  const track = trackRef.current; const { far, here, lost, slips } = track; const pulse = useRef<Pulse | null>(null); const run = useRef<{ stop: () => Promise<void> } | null>(null); const level = useSharedValue(0); const s = surahOf(from);
  useEffect(() => { reciteEngine.warm?.(); }, []); useEffect(() => () => { void run.current?.stop().catch(() => {}); }, []);
  const [last, setLast] = useState<Slip | null>(null); useEffect(() => { if (!last) return; const t = setTimeout(() => setLast(null), 4000); return () => clearTimeout(t); }, [last]);
  const onEvent = (e: ReciteEvent) => { const t = trackRef.current; const s = t.on(e); pulse.current?.word(t.far, Date.now()); if (s) { buzz(); setLast(s); } stir(); };
  // Someone who stops in the middle with the words hidden is shown the next one.
  useEffect(() => { if (state !== 'on' || !blind) return; const i = setInterval(() => { const t = trackRef.current; if (t.far >= 0 && t.far < t.total - 1 && pulse.current?.state(t.total, Date.now()) === 'stuck') { t.help(); pulse.current.rest(Date.now()); stir(); } }, 300); return () => clearInterval(i); }, [state, blind]);
  const start = async () => { stopAudio(); readyBuzz(); setError(''); trackRef.current = fresh(from, to); pulse.current = new Pulse(Date.now()); setLast(null); setPicked(null); setState('loading'); try { run.current = await reciteEngine.start({ surah: s.n, from: refOf(from).ayah, to: refOf(to).ayah, pronunciation: pron, onEvent, onProgress: setPct, onLevel: (l) => { pulse.current?.level(l, Date.now()); level.value = withSpring(l, spring.soft); } }); pulse.current.rest(Date.now()); setState('on'); } catch (e) { setState('idle'); setError(e instanceof Error ? e.message : 'The microphone could not start.'); } };
  const end = async () => { const r = run.current; run.current = null; level.value = 0; try { await r?.stop(); } catch { /* already stopped */ } const t = trackRef.current; t.here = null; setState('done'); if (t.far >= 0) useHifz.getState().addTake(takeOf(t)); };
  const grade = () => { const a = [...new Set(slips.map((x) => x.ayah))]; useHifz.getState().grade(q.portion!, slips.length === 0 ? 'fluent' : slips.length <= Math.max(2, track.list.length / 3) ? 'hesitant' : 'forgot', a); router.dismissTo('/hifz'); }; const complete = far >= track.total - 2;
  const RED = th.dark ? '#FF7A6B' : '#C4271A';
  // The page follows the voice, so the ayah being recited stays in sight.
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null); const tops = useRef<Record<number, number>>({}); const on = here?.ayah; useEffect(() => { if (state === 'on' && on !== undefined && tops.current[on] !== undefined) scroll.current?.scrollTo({ y: Math.max(0, tops.current[on] - 90), animated: true }); }, [on, state]);
  const rule = picked ? ruleFor(picked.error, picked.ayah, picked.word) : undefined;
  const said = (x: Slip) => (x.words > 1 ? `${x.words} words were passed over` : slipText(x.error));
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}><Page back scroll={false} title={state === 'idle' ? 'Recite' : spanName(from, to)} atmosphere={<Atmosphere scene="arches" veil={0.5} light={[0.5, 0.95]} reach={state === 'on' ? 0.8 : 0.45} density={state === 'on' ? 0.8 : 0.3} pattern={0.5} />}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: pad, paddingBottom: ins.bottom + 220 }} showsVerticalScrollIndicator={false}>
        {state === 'idle' ? <><T v="display" style={{ marginTop: 12 }}>{spanName(from, to)}</T><T tone="soft" style={{ marginTop: 8 }}>{`Press the button and recite. The words appear as you say them, and if you get stuck the next one is shown. A mistake turns red, and your phone ${canBuzz ? 'vibrates' : 'gives a soft knock'}.`}</T>
          <View style={{ marginTop: 18 }}><Row title={s.name} sub="Change surah" onPress={() => setChoosing(true)} /><Row title="From ayah" right={<Stepper label="From ayah" value={refOf(from).ayah} min={1} max={s.count} onChange={(n) => { const f = s.first + n - 1; setFrom(f); if (to < f) setTo(f); }} />} /><Row title="To ayah" right={<Stepper label="To ayah" value={refOf(to).ayah} min={refOf(from).ayah} max={s.count} onChange={(n) => setTo(s.first + n - 1)} />} />{!more ? <Row title="More options" onPress={() => setMore(true)} last /> : <><Row title="Keep the words hidden" sub="They show as you recite them" right={<Toggle label="Keep the words hidden" on={blind} onChange={setBlind} />} /><Row title="Also check pronunciation" sub="Letters, doubling, madd, ghunnah and qalqalah. Still learning, so it may miss or misjudge" right={<Toggle label="Also check pronunciation" on={pron} onChange={setPron} />} last /></>}</View>
          <T v="meta" tone="faint" style={{ marginTop: 16 }}>Your voice is understood on this device and is never sent anywhere or saved. The first time, it needs to download about 40 MB. It supports the reading of Ḥafṣ, and does not replace a teacher.</T></>
          : <><View style={{ paddingTop: 8 }}>{state === 'done' ? <View style={{ marginBottom: 14 }}><T v="title">{far < 0 && !old ? 'Nothing was heard' : slips.length === 0 ? 'Nothing was marked' : slips.length === 1 ? 'One place to look at' : `${slips.length} places to look at`}</T><T tone="soft" style={{ marginTop: 4 }}>{far < 0 && !old ? 'Try again closer to the phone, somewhere quieter.' : slips.length ? 'Touch a marked word to see what was heard and listen to it.' : complete || old ? 'It was heard right through.' : `It followed you for ${far + 1} words.`}</T></View> : null}
            <Recited track={track} beat={beat} show={state === 'done' ? 'all' : blind ? 'heard' : 'faint'} size={size} live={state === 'on'} picked={picked?.id} onPick={setPicked} onTop={(a, y) => { tops.current[a] = y; }} /></View></>}
      </ScrollView></Page>
      <SurahPicker open={choosing} onClose={() => setChoosing(false)} current={s.n} onPick={(f) => { const x = surahOf(f); setFrom(f); setTo(Math.min(x.first + x.count - 1, f + 6)); }} />
      <Glass radius={24} style={{ position: 'absolute', left: 12, right: 12, bottom: Math.max(ins.bottom, 12), maxWidth: 560, width: width - 24, alignSelf: 'center' }}><View style={{ padding: 16, gap: 12 }}>
        {error ? <T tone="error">{error}</T> : null}
        {state === 'idle' ? <Button title="Start reciting" icon="mic" onPress={() => void start()} disabled={!reciteEngine.available} /> : state === 'loading' ? <View style={{ gap: 10 }}><T center tone="soft">{pct > 0 && pct < 1 ? `Getting ready for the first time, ${Math.round(pct * 100)}%` : 'Preparing to listen'}</T><View style={{ height: 2, backgroundColor: th.line }}><View style={{ height: 2, width: `${pct * 100}%`, backgroundColor: th.gold }} /></View></View>
          : state === 'on' ? <View style={{ alignItems: 'center', gap: 10 }}>{last ? <T v="strong" center style={{ color: RED }} accessibilityLiveRegion="assertive">{said(last)}. Ayah {refOf(last.ayah).ayah}</T> : <T tone="soft">{lost && far < 0 ? 'Listening' : lost ? 'Finding your place' : here ? `Ayah ${refOf(here.ayah).ayah}` : 'Begin when you are ready'}</T>}<Tap onPress={() => void end()} accessibilityLabel="Finish reciting" style={{ width: 74, height: 74, alignItems: 'center', justifyContent: 'center' }}><Orb level={level} /><View style={{ width: 22, height: 22, borderRadius: 4, backgroundColor: th.onGold }} /></Tap><T v="meta" tone="faint">Touch to finish</T></View>
            : picked ? <View style={{ gap: 10 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T v="strong">{said(picked)}</T><T v="meta" tone="soft">{picked.confidence === null ? `Ayah ${refOf(picked.ayah).ayah}` : `Ayah ${refOf(picked.ayah).ayah}. ${picked.confidence > 0.85 ? 'Fairly sure' : picked.confidence > 0.7 ? 'Likely' : 'Not certain'}, ${Math.round(picked.confidence * 100)}%`}</T></View><IconButton name="close" size={17} label="Close" color={th.soft} onPress={() => setPicked(null)} /></View>{rule ? <T v="meta" tone="soft">{rule.name}. {rule.note}</T> : null}<Button kind="quiet" icon="play" title="Hear it recited" onPress={() => void play(picked.ayah, { from: picked.ayah, to: picked.ayah })} /></View>
              : <View style={{ flexDirection: 'row', gap: 10 }}><Button kind="quiet" title="Recite again" style={{ flex: 1 }} onPress={() => { trackRef.current = fresh(from, to); setState('idle'); }} />{q.portion && complete ? <Button title="Save review" style={{ flex: 1 }} onPress={grade} /> : null}</View>}
        {!reciteEngine.available && state === 'idle' ? <T v="meta" tone="soft" center>Listening is off on this preview page. It works in the web app.</T> : null}
      </View></Glass>
    </View>
  );
}
