import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { play, stop, usePlayer } from '../../src/audio/player';
import { pageOf, wordCount } from '../../src/data/quran';
import { translationSync } from '../../src/data/translations';
import { GUTTER, MEASURE, useTheme } from '../../src/design/theme';
import type { Grade } from '../../src/hifz/schedule';
import { QuranText } from '../../src/reader/QuranText';
import { useHifz } from '../../src/state/hifz';
import { useSettings } from '../../src/state/settings';
import { Button, Choice, Empty, Glass, IconButton, Page, Row, Stepper, T, Tabs, Tap, Toggle, thud, tick } from '../../src/ui/kit';
import { Sheet } from '../../src/ui/Sheet';
import { spanName } from '../(tabs)/hifz';

type Mode = 'listen' | 'hide' | 'test';
export default function Session() {
  const { id } = useLocalSearchParams<{ id: string }>(); const p = useHifz((s) => s.portions.find((x) => x.id === id)); const router = useRouter(); const th = useTheme(); const ins = useSafeAreaInsets(); const { width } = useWindowDimensions(); const pad = Math.max(GUTTER, (width - MEASURE) / 2); const size = useSettings((s) => s.arabicSize);
  const [mode, setMode] = useState<Mode>(p?.reviews.length ? 'test' : 'listen'); const [level, setLevel] = useState(1); const [open, setOpen] = useState<Record<string, true>>({}); const [step, setStep] = useState(0); const [each, setEach] = useState(3); const [weak, setWeak] = useState<number[]>([]); const [grading, setGrading] = useState(false); const [meaning, setMeaning] = useState(false);
  const pAyah = usePlayer((s) => s.ayah); const words = usePlayer((s) => s.words); const playing = usePlayer((s) => s.playing); const error = usePlayer((s) => s.error); const list = useMemo(() => (p ? Array.from({ length: p.to - p.from + 1 }, (_, i) => p.from + i) : []), [p]);
  useEffect(() => { setOpen({}); }, [level, mode]); useEffect(() => () => { if (usePlayer.getState().range) stop(); }, []);
  // Hiding is steady, not random on every render: the same words stay hidden until the level changes.
  const hidden = useCallback((a: number, w: number) => { if (open[`${a}-${w}`]) return false; if (mode === 'test') return a > p!.from + step - 1 && !(a === p!.from + step && w < 0); if (mode !== 'hide') return false; if (level === 3) return true; const x = ((a * 31 + w * 17) * 2654435761) % 100; return level === 1 ? Math.abs(x) < 28 : w > 0 && Math.abs(x) < 62; }, [open, mode, level, step, p]);
  if (!p) return <Page back><Empty title="This portion was removed" line="Choose another from Memorise." action={<Button title="Back to Memorise" onPress={() => router.replace('/hifz')} />} /></Page>;
  const finish = (g: Grade) => { thud(); useHifz.getState().grade(p.id, g, weak); stop(); if (router.canGoBack()) router.back(); else router.replace('/hifz'); }; const all = step >= list.length;
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}><Page back scroll={false} title={spanName(p.from, p.to)} right={<IconButton name="book" size={20} label="Open in the mushaf" onPress={() => router.push(`/read?ayah=${p.from}`)} style={{ marginRight: -10 }} />} header={<Tabs items={[{ key: 'listen', label: 'Listen and repeat' }, { key: 'hide', label: 'Hide and reveal' }, { key: 'test', label: 'From memory' }]} value={mode} onChange={setMode} />}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: pad, paddingTop: 16, paddingBottom: ins.bottom + 230 }} showsVerticalScrollIndicator={false}>
        {mode === 'test' ? <T tone="soft" style={{ marginBottom: 8 }}>Recite each ayah aloud, then reveal it to check yourself. Hold any ayah that slipped to mark it.</T> : null}
        {list.map((a, n) => { const slipped = weak.includes(a); return (
          <Tap key={a} scale={1} onPress={() => { if (mode === 'test' && n === step) { tick(); setStep(step + 1); } else if (mode === 'listen') void play(a, { from: a, to: a, each }); }} onLongPress={() => { thud(); setWeak((w) => (slipped ? w.filter((x) => x !== a) : [...w, a])); }} accessibilityHint="Hold to mark as weak" style={{ paddingVertical: 12, paddingHorizontal: 12, marginHorizontal: -12, borderRadius: 8, borderRightWidth: 2, borderRightColor: slipped ? th.error : 'transparent', backgroundColor: pAyah === a && playing ? th.wash : undefined }}>
            <QuranText ayah={a} size={size} words={pAyah === a ? words : null} hidden={mode === 'listen' ? undefined : (w) => hidden(a, w)} onWord={mode === 'hide' ? (w) => { tick(); setOpen((o) => ({ ...o, [`${a}-${w}`]: true })); } : undefined} />
            {meaning ? <T v="read" tone="soft" style={{ fontSize: 15.5, lineHeight: 23, marginTop: 6 }}>{translationSync('hilali')![a]}</T> : null}</Tap>); })}
      </ScrollView></Page>
      <Glass radius={24} style={{ position: 'absolute', left: 12, right: 12, bottom: Math.max(ins.bottom, 12), maxWidth: 560, width: width - 24, alignSelf: 'center' }}><View style={{ padding: 16, gap: 12 }}>
        {mode === 'listen' ? <><View style={{ flexDirection: 'row', alignItems: 'center' }}><T style={{ flex: 1 }}>Each ayah</T><Stepper label="Times for each ayah" value={each} min={1} max={20} onChange={setEach} format={(x) => `${x}×`} /></View>{error ? <T v="meta" tone="error">{error}</T> : null}<Button title={playing ? 'Stop' : 'Play the portion'} icon={playing ? 'pause' : 'play'} onPress={() => (playing ? stop() : void play(p.from, { from: p.from, to: p.to, each, whole: 1 }))} /></>
          : mode === 'hide' ? <><Choice items={[{ key: 1, label: 'A few words' }, { key: 2, label: 'Most words' }, { key: 3, label: 'Everything' }]} value={level} onChange={setLevel} /><T v="meta" tone="soft">Touch a hidden word to bring it back.</T></>
            : <View style={{ flexDirection: 'row', gap: 10 }}><Button kind="quiet" title="Check by voice" icon="mic" style={{ flex: 1 }} onPress={() => router.push(`/recite?from=${p.from}&to=${p.to}&portion=${p.id}`)} />{all ? null : <Button title="Reveal next" style={{ flex: 1 }} onPress={() => { tick(); setStep(step + 1); }} />}</View>}
        {mode === 'test' && !all ? null : <Button kind={mode === 'test' ? 'primary' : 'quiet'} title="Finish this portion" onPress={() => setGrading(true)} />}
      </View></Glass>
      <Sheet open={grading} onClose={() => setGrading(false)} title="How did it feel?"><Row title="It flowed" sub="Leave longer before the next time" onPress={() => finish('fluent')} /><Row title="I hesitated" sub="Bring it back at about the same distance" onPress={() => finish('hesitant')} /><Row title="I need to relearn it" sub="Bring it back tomorrow" onPress={() => finish('forgot')} /><Row title="Show the meaning" right={<Toggle label="Show the meaning" on={meaning} onChange={setMeaning} />} last /><T v="meta" tone="faint" style={{ marginTop: 10 }}>{weak.length ? `${weak.length} ${weak.length === 1 ? 'ayah' : 'ayahs'} marked as weak.` : `${list.reduce((n, a) => n + wordCount(a), 0)} words on page ${pageOf(p.from)}.`}</T></Sheet>
    </View>
  );
}
