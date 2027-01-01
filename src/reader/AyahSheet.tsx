import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Share, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { play } from '../audio/player';
import { AYAHS, SURAHS, pageOf, refOf, surahOf } from '../data/quran';
import { translationById, translationSync } from '../data/translations';
import { Burst } from '../design/Atmosphere';
import { spring, useTheme } from '../design/theme';
import { useHifz } from '../state/hifz';
import { SAVED, useLibrary } from '../state/library';
import { useSettings } from '../state/settings';
import { Button, Choice, IconButton, Row, Stepper, T, styles, thud } from '../ui/kit';
import { Sheet } from '../ui/Sheet';
import { QuranText } from './QuranText';

export const shareText = (i: number) => { const s = useSettings.getState(); const id = s.translations.find((t) => t !== 'translit' && translationSync(t)) ?? 'hilali'; const r = refOf(i); return `${AYAHS[i]}\n\n${translationSync(id)![i]}\n\n${SURAHS[r.surah - 1].name} ${r.surah}:${r.ayah}. ${translationById(id)!.title}, ${translationById(id)!.author}`; };

export function BookmarkButton({ ayah, size = 24 }: { ayah: number; size?: number }) {
  const th = useTheme(); const kept = useLibrary((s) => s.bookmarks.some((b) => b.ayah === ayah)); const k = useSharedValue(0); const y = useSharedValue(0);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <View><Burst k={k} /><Animated.View style={a}><IconButton name="bookmark" size={size} filled={kept} color={kept ? th.gold : th.soft} label={kept ? 'Remove bookmark' : 'Bookmark'} onPress={() => { const added = useLibrary.getState().toggleBookmark(ayah); thud(); if (added) { k.value = 0; k.value = withTiming(1, { duration: 850 }); y.value = withSequence(withTiming(-5, { duration: 90 }), withSpring(0, spring.tap)); } }} /></Animated.View></View>;
}
type Mode = 'menu' | 'note' | 'repeat' | 'file';
export function AyahSheet({ ayah, onClose }: { ayah: number | null; onClose: () => void }) {
  const th = useTheme(); const router = useRouter(); const [last, setLast] = useState(ayah ?? 0); const [mode, setMode] = useState<Mode>('menu'); const [draft, setDraft] = useState('');
  const [to, setTo] = useState(0); const [each, setEach] = useState(3); const [whole, setWhole] = useState(1); const [name, setName] = useState('');
  useEffect(() => { if (ayah !== null) { setLast(ayah); setMode('menu'); setTo(ayah); setDraft(useLibrary.getState().notes[ayah]?.text ?? ''); } }, [ayah]);
  const mark = useLibrary((s) => s.bookmarks.find((b) => b.ayah === last)); const cols = useLibrary((s) => s.collections); const lib = useLibrary.getState; const r = refOf(last); const s = surahOf(last); const end = s.first + s.count - 1;
  const go = (path: Parameters<typeof router.push>[0]) => { onClose(); router.push(path); };
  const title = mode === 'note' ? 'Note' : mode === 'repeat' ? 'Repeat' : mode === 'file' ? 'Collection' : `${s.name} ${r.surah}:${r.ayah}`;
  return (
    <Sheet open={ayah !== null} onClose={onClose} title={title} left={mode !== 'menu' ? <IconButton name="back" label="Back" size={19} style={{ marginLeft: -12 }} onPress={() => setMode('menu')} /> : <View style={{ marginLeft: -12 }}><BookmarkButton ayah={last} /></View>}>
      {mode === 'menu' ? <>
        <QuranText ayah={last} size={23} lines={3} mark={false} style={{ lineHeight: 48, marginBottom: 6 }} />
        {mark ? <Row icon="bookmark" title={mark.collection} sub="Move to another collection" onPress={() => setMode('file')} /> : null}
        <Row icon="play" title="Play from here" onPress={() => { onClose(); void play(last); }} />
        <Row icon="repeat" title="Repeat a passage" sub="For learning by ear" onPress={() => setMode('repeat')} />
        <Row icon="study" title="Tafsir, words and translations" onPress={() => go(`/ayah?i=${last}`)} />
        <Row icon="book" title="Tajweed in this ayah" sub="Every rule, and the word it is on" onPress={() => go(`/ayah?i=${last}&tab=tajweed`)} />
        <Row icon="note" title={draft ? 'Edit note' : 'Write a note'} sub={draft ? draft.slice(0, 60) : undefined} onPress={() => setMode('note')} />
        <Row icon="mic" title="Recite from here" sub="Check your memory" onPress={() => go(`/recite?from=${last}&to=${Math.min(end, last + 9)}`)} />
        <Row icon="hifz" title="Memorise this page" onPress={() => { let a = last, b = last; while (a > s.first && pageOf(a - 1) === pageOf(last)) a--; while (b < end && pageOf(b + 1) === pageOf(last)) b++; useHifz.getState().addPortion(a, b); go('/hifz'); }} />
        <Row icon="share" title="Share" onPress={() => { Share.share({ message: shareText(last) }).catch(() => {}); }} last />
      </> : mode === 'note' ? <>
        <TextInput multiline autoFocus value={draft} onChangeText={setDraft} placeholder="What do you want to remember about this ayah?" placeholderTextColor={th.faint} style={[styles(th).field, { minHeight: 150, paddingTop: 14, textAlignVertical: 'top', lineHeight: 23 }]} accessibilityLabel="Note" />
        <T v="meta" tone="faint" style={{ marginVertical: 12 }}>Notes stay on this device.</T><Button title="Save note" onPress={() => { lib().setNote(last, draft); thud(); onClose(); }} />
      </> : mode === 'repeat' ? <>
        <Row title="From" right={<T v="strong">Ayah {r.ayah}</T>} />
        <Row title="To" right={<Stepper label="Last ayah" value={to - s.first + 1} min={r.ayah} max={s.count} onChange={(n) => setTo(s.first + n - 1)} />} />
        <Row title="Each ayah" right={<Stepper label="Times for each ayah" value={each} min={1} max={20} onChange={setEach} format={(n) => `${n}×`} />} />
        <Row title="Whole passage" right={<Stepper label="Times for the passage" value={whole} min={0} max={20} onChange={setWhole} format={(n) => (n === 0 ? 'Loop' : `${n}×`)} />} last />
        <Button title="Start repeating" icon="play" style={{ marginTop: 12 }} onPress={() => { onClose(); void play(last, { from: last, to, each, whole }); }} />
      </> : <>
        <Choice items={cols.map((c) => ({ key: c, label: c }))} value={mark?.collection ?? SAVED} onChange={(c) => { lib().moveBookmark(last, c); onClose(); }} />
        <TextInput value={name} onChangeText={setName} placeholder="New collection" placeholderTextColor={th.faint} style={[styles(th).field, { marginTop: 18, marginBottom: 12 }]} accessibilityLabel="New collection name" />
        <Button kind="quiet" title="Create and move here" disabled={!name.trim()} onPress={() => { lib().addCollection(name); lib().moveBookmark(last, name.trim()); setName(''); onClose(); }} />
      </>}
    </Sheet>
  );
}
