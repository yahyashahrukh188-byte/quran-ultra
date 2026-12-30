import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { runAction, understand, type Done } from '../../src/ai/actions';
import { AiError, ask, type ApiMessage, type Events } from '../../src/ai/claude';
import { askHost, hostClaude } from '../../src/ai/host';
import { readKey } from '../../src/ai/key';
import type { Source } from '../../src/ai/tools';
import { verify } from '../../src/ai/verify';
import { changeReciter, setGap, setRate, usePlayer } from '../../src/audio/player';

import { searchMeaning } from '../../src/data/search';
import { Atmosphere } from '../../src/design/Atmosphere';
import { F, GUTTER, MEASURE, useTheme } from '../../src/design/theme';
import { AyahCard } from '../ayah';
import { useChats, type Message } from '../../src/state/chats';
import { useSettings } from '../../src/state/settings';
import { Icon } from '../../src/ui/Icon';
import { Button, IconButton, Khatam, Row, T, Tap, TextLink, styles, tick } from '../../src/ui/kit';
import { Sheet } from '../../src/ui/Sheet';
import { AiSettings } from '../../src/ai/AiSettings';

const IDEAS = ['Make it light mode', 'Play Al-Mulk by Minshawi', 'What does Ayat al-Kursi teach about Allah?', 'Which ayahs speak about hope after sin?', 'Help me revise the last three surahs'];
export default function Study() {
  const th = useTheme(); const ins = useSafeAreaInsets(); const { width } = useWindowDimensions(); const pad = Math.max(GUTTER, (width - MEASURE) / 2); const router = useRouter(); const playing = usePlayer((s) => s.surah !== null);
  const { chats, current, open, put, remove } = useChats(); const chat = chats.find((c) => c.id === current); const [q, setQ] = useState(''); const [key, setKey] = useState<string | null>(null); const [live, setLive] = useState<{ text: string; step: string; sources: Source[]; done: Done[] } | null>(null); const [host, setHost] = useState(false); const smart = !!key || host; const [sheet, setSheet] = useState<'history' | 'setup' | null>(null); const [find, setFind] = useState('');
  const model = useSettings((s) => s.aiModel); const abort = useRef<AbortController | null>(null); const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const refresh = useCallback(() => { void readKey().then(setKey); }, []); useEffect(refresh, [refresh]); useEffect(() => { void hostClaude().then((h) => setHost(!!h)); }, []);
  const send = async (raw: string) => {
    const text = raw.trim(); if (!text || live) return; tick(); setQ(''); const id = chat?.id ?? `${Date.now()}`; const user: Message = { id: `${Date.now()}u`, role: 'user', text, sources: [] };
    const history: ApiMessage[] = (chat?.messages ?? []).filter((m) => !m.hits && !m.error && !(m.done && !m.text) && m.text).map((m) => ({ role: m.role, content: m.text })); put(id, text.slice(0, 80), (m) => [...m, user]);
    const add = (m: Omit<Message, 'id' | 'role'>) => put(id, '', (x) => [...x, { id: `${Date.now()}a`, role: 'assistant', ...m }]);
    const wish = understand(text); if (wish) { try { add({ text: '', sources: [], done: [await runAction(wish.name, wish.input)] }); } catch (e) { add({ text: '', sources: [], error: e instanceof Error ? e.message : 'That could not be done.' }); } return; }
    if (!smart) { add({ text: '', sources: [], hits: searchMeaning(text, 6).map((h) => h.ayah) }); return; }
    let out = ''; const sources: Source[] = []; const done: Done[] = []; setLive({ text: '', step: 'Reading your question', sources, done }); abort.current = new AbortController();
    try {
      const events: Events = { signal: abort.current.signal, onText: (t) => { out += t; setLive((l) => l && { ...l, text: out, step: t.trim() ? '' : l.step }); }, onStep: (step) => setLive((l) => l && { ...l, step }), onDone: (d) => { done.push(d); setLive((l) => l && { ...l, done: [...done] }); }, onSource: (s) => { if (!sources.some((x) => x.title === s.title && x.detail === s.detail)) sources.push(s); } };
      const asked = clean([...history, { role: 'user', content: text }]); const sample = key ? null : await hostClaude(); if (key) await ask(key, model, asked, events); else if (sample) await askHost(sample, asked, events);
      add({ text: out.trim(), sources, done });
    } catch (e) { if (abort.current?.signal.aborted) { if (out.trim() || done.length) add({ text: out.trim(), sources, done }); } else add({ text: out.trim(), sources, done, error: e instanceof AiError ? e.message : 'Something went wrong. Ask again.' }); } finally { setLive(null); }
  };
  const ordered = chats.filter((c) => !find.trim() || c.title.toLowerCase().includes(find.toLowerCase()) || c.messages.some((m) => m.text.toLowerCase().includes(find.toLowerCase()))); const bottom = Math.max(ins.bottom, 12) + 70 + (playing ? 64 : 0);
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}><Atmosphere light={[0.5, chat ? 0.02 : 0.24]} reach={chat ? 0.5 : 0.62} density={live ? 1 : 0.55} pattern={chat ? 0.4 : 1} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingTop: ins.top + 6, paddingHorizontal: pad, flexDirection: 'row', alignItems: 'center', minHeight: ins.top + 56 }}><T v="title" style={{ flex: 1 }} accessibilityRole="header">Study</T>{chat ? <IconButton name="plus" label="New conversation" onPress={() => { abort.current?.abort(); open(null); }} /> : null}<IconButton name="queue" label="Past conversations" onPress={() => setSheet('history')} /><IconButton name="settings" label="Study settings" onPress={() => setSheet('setup')} style={{ marginRight: -10 }} /></View>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, paddingBottom: 24, flexGrow: 1 }} onContentSizeChange={() => { if (live) scroll.current?.scrollToEnd({ animated: true }); }}>
          {!chat ? <View style={{ paddingTop: 34 }}><Khatam size={62} /><T v="display" style={{ marginTop: 22 }}>What would you like to understand?</T><T tone="soft" style={{ marginTop: 10 }}>{smart ? 'It looks up ayahs, tafsir and roots before it answers, and shows you where each answer came from.' : 'Ask anything and see the ayahs closest to your question. Connect Claude for full answers with tafsir.'}</T>
            {smart ? null : <View style={{ marginTop: 14 }}><TextLink title="Connect Claude" onPress={() => setSheet('setup')} /></View>}<View style={{ marginTop: 24 }}>{IDEAS.map((x, i) => <Tap key={x} onPress={() => void send(x)} accessibilityLabel={x} style={{ paddingVertical: 15, borderTopWidth: 1, borderTopColor: th.line, borderBottomWidth: i === IDEAS.length - 1 ? 1 : 0, borderBottomColor: th.line }}><T>{x}</T></Tap>)}</View></View>
            : chat.messages.map((m) => m.role === 'user' ? <Animated.View key={m.id} entering={FadeInDown.duration(220)} style={{ marginTop: 26, borderLeftWidth: 2, borderLeftColor: th.gold, paddingLeft: 14 }}><T v="heading" selectable>{m.text}</T></Animated.View>
              : <View key={m.id} style={{ marginTop: 16 }}>{m.done?.length ? <DoneList done={m.done} /> : null}{m.hits ? <Passages hits={m.hits} onSetup={() => setSheet('setup')} /> : m.text ? <Answer text={m.text} sources={m.sources} /> : null}{m.error ? <T tone="error" style={{ marginTop: 10 }}>{m.error}</T> : null}</View>)}
          {live ? <View style={{ marginTop: 16 }}>{live.done.length ? <DoneList done={live.done} /> : null}{live.text.trim() ? <Answer text={live.text} sources={[]} /> : null}{live.step ? <Thinking label={live.step} /> : null}</View> : null}
        </ScrollView>
        <View style={{ paddingHorizontal: pad, paddingBottom: bottom, paddingTop: 8 }}><View style={{ flexDirection: 'row', alignItems: 'flex-end' }}><TextInput value={q} onChangeText={setQ} multiline placeholder={smart ? 'Ask, or say “light mode”' : 'Search by meaning, or say “light mode”'} placeholderTextColor={th.faint} accessibilityLabel="Your question" style={[styles(th).field, { flex: 1, maxHeight: 130, paddingTop: 14, paddingBottom: 14, paddingRight: 54, backgroundColor: th.raised, borderRadius: 12 }]} onSubmitEditing={() => void send(q)} submitBehavior="submit" blurOnSubmit={Platform.OS === 'web' ? true : undefined} returnKeyType="send" />
          <Tap onPress={() => (live ? abort.current?.abort() : void send(q))} disabled={!live && !q.trim()} accessibilityLabel={live ? 'Stop' : 'Send'} style={{ position: 'absolute', right: 7, bottom: 6, width: 38, height: 38, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: live || q.trim() ? th.gold : 'transparent' }}><Icon name={live ? 'pause' : 'send'} size={19} color={live || q.trim() ? th.onGold : th.faint} /></Tap></View></View>
      </KeyboardAvoidingView>
      <Sheet open={sheet === 'history'} onClose={() => setSheet(null)} title="Past conversations" tall><TextInput value={find} onChangeText={setFind} placeholder="Search conversations" placeholderTextColor={th.faint} style={[styles(th).field, { marginBottom: 8 }]} accessibilityLabel="Search conversations" />{ordered.length ? ordered.map((c) => <Row key={c.id} title={c.title} sub={new Date(c.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })} onPress={() => { open(c.id); setSheet(null); }} right={<IconButton name="trash" size={17} color={th.faint} label="Delete conversation" onPress={() => remove(c.id)} />} />) : <T tone="soft" style={{ paddingVertical: 20 }}>{chats.length ? 'No conversation matches.' : 'Your conversations will be kept here, on this device.'}</T>}</Sheet>
      <Sheet open={sheet === 'setup'} onClose={() => { setSheet(null); refresh(); }} title="Study settings"><AiSettings onChange={refresh} /></Sheet>
    </View>
  );
}
/** Roles must alternate; after a stopped answer two questions can sit side by side. */
const clean = (m: ApiMessage[]) => m.reduce<ApiMessage[]>((a, x) => { const l = a[a.length - 1]; if (!x.content) return a; if (l && l.role === x.role) l.content = `${l.content as string}\n\n${x.content as string}`; else a.push({ ...x }); return a; }, []).filter((x, i) => i > 0 || x.role === 'user');
function DoneList({ done }: { done: Done[] }) { const th = useTheme(); const [gone, setGone] = useState<Record<number, true>>({}); return <View style={{ gap: 8, marginBottom: 6 }}>{done.map((d, i) => <Animated.View key={i} entering={FadeInDown.duration(220)} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 34 }}><Icon name="check" size={18} color={th.gold} /><T style={{ flex: 1 }} tone={gone[i] ? 'faint' : 'ink'}>{gone[i] ? 'Changed back' : d.text}</T>{d.undo && !gone[i] ? <TextLink title="Undo" onPress={() => { const { rate, reciter, gap, ...rest } = d.undo!; useSettings.getState().set(rest); if (rate !== undefined) setRate(rate); if (gap !== undefined) setGap(gap); if (reciter !== undefined) changeReciter(reciter); setGone((g) => ({ ...g, [i]: true })); }} /> : null}</Animated.View>)}</View>; }
function Thinking({ label }: { label: string }) { const k = useSharedValue(0.45); const still = useReducedMotion(); useEffect(() => { if (!still) k.value = withRepeat(withTiming(1, { duration: 950 }), -1, true); }, [k, still]); const a = useAnimatedStyle(() => ({ opacity: still ? 1 : k.value })); return <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}><Animated.View style={a}><Khatam size={24} width={1.4} /></Animated.View><T tone="soft">{label}</T></View>; }
function Passages({ hits, onSetup }: { hits: number[]; onSetup: () => void }) { const router = useRouter(); return <View><T tone="soft">{hits.length ? 'These ayahs come closest to your question. They were matched by meaning on your device; no AI wrote anything here.' : 'No ayah came close enough. Try other words.'}</T>{hits.map((h) => <AyahCard key={h} ayah={h} onPress={() => router.push(`/ayah?i=${h}`)} />)}<View style={{ marginTop: 16 }}><TextLink title="Connect Claude for a full answer" onPress={onSetup} /></View></View>; }
function Rich({ text }: { text: string }) { return <View style={{ gap: 11 }}>{text.trim().split(/\n{2,}|\n(?=- |#)/).map((p, i) => { const h = /^#+\s/.test(p); const li = /^- /.test(p); const parts = p.replace(/^#+\s|^- /, '').split(/\*\*(.+?)\*\*/g); return <View key={i} style={li ? { flexDirection: 'row', gap: 10 } : undefined}>{li ? <T v="read" tone="gold">–</T> : null}<T v={h ? 'heading' : 'read'} selectable style={li ? { flex: 1 } : undefined}>{parts.map((x, n) => (n % 2 ? <T key={n} v="read" style={{ fontFamily: F.uiMedium, fontSize: 16 }}>{x}</T> : x))}</T></View>; })}</View>; }
function Answer({ text, sources }: { text: string; sources: Source[] }) {
  const router = useRouter(); const th = useTheme(); const [all, setAll] = useState(false); const cited = sources.filter((s) => s.kind !== 'search'); const shown = all ? cited : cited.slice(0, 4);
  return <View style={{ gap: 14 }}>{verify(text).map((p, i) => p.kind === 'text' ? <Rich key={i} text={p.text} /> : p.kind === 'withheld' ? <T key={i} v="meta" tone="faint">An Arabic passage was left out here because it could not be matched to the Quran text.</T> : <View key={i} style={{ borderLeftWidth: 1, borderLeftColor: th.gold, paddingLeft: 14, marginVertical: -4 }}>{Array.from({ length: (p.to ?? p.ayah) - p.ayah + 1 }, (_, n) => <AyahCard key={n} ayah={p.ayah + n} onPress={() => router.push(`/ayah?i=${p.ayah + n}`)} />)}</View>)}
    {cited.length ? <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: th.line, paddingTop: 12, gap: 7 }}><T v="label" tone="soft">Looked up for this answer</T>{shown.map((s, i) => <Tap key={i} disabled={s.ayah === undefined} onPress={() => { if (s.tafsir) useSettings.getState().set({ tafsir: s.tafsir }); router.push(`/ayah?i=${s.ayah}&tab=tafsir`); }} accessibilityLabel={`${s.title}, ${s.detail}`}><T v="meta" tone={s.ayah !== undefined ? 'gold' : 'soft'}>{s.title}. {s.detail}</T></Tap>)}{cited.length > 4 && !all ? <TextLink title={`${cited.length - 4} more`} onPress={() => setAll(true)} /> : null}<T v="meta" tone="faint" style={{ marginTop: 4 }}>The explanation is written by AI from these sources and can be mistaken. Ask a qualified scholar about rulings.</T></View> : null}</View>;
}
