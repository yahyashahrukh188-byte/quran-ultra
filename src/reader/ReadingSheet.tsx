import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AYAHS } from '../data/quran';
import { COLOURS } from '../data/tajweed';
import { THEMES, useTheme } from '../design/theme';
import { useSettings, type ThemeId } from '../state/settings';
import { Choice, Row, Stepper, T, Tap, Toggle, tick } from '../ui/kit';
import { Sheet } from '../ui/Sheet';
import { F } from '../design/theme';

const NAMES: Record<ThemeId, string> = { midnight: 'Midnight', obsidian: 'Obsidian', ivory: 'Ivory', classic: 'Classic' };
export function ThemePicker() {
  const s = useSettings(); const th = useTheme();
  return <View style={{ flexDirection: 'row', gap: 10 }}>{(Object.keys(THEMES) as ThemeId[]).map((id) => { const t = THEMES[id]; const on = s.theme === id; return (
    <Tap key={id} style={{ flex: 1, gap: 7 }} onPress={() => { tick(); s.set({ theme: id }); }} accessibilityLabel={`${NAMES[id]} theme`} accessibilityState={{ selected: on }}>
      <View style={{ height: 66, borderRadius: 8, backgroundColor: t.bg, borderWidth: on ? 2 : 1, borderColor: on ? th.gold : th.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><T v="arabic" allowFontScaling={false} style={{ fontFamily: F.quran, color: t.quran, fontSize: 21, lineHeight: 50 }}>{AYAHS[0].split(' ')[1]}</T></View>
      <T v="meta" center tone={on ? 'ink' : 'soft'}>{NAMES[id]}</T></Tap>); })}</View>;
}
/** What each colour asks of the reader. */
export function ColourKey() {
  const th = useTheme(); return <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, paddingTop: 6, paddingBottom: 16 }}>{Object.values(COLOURS).map((c) => <View key={c.name} style={{ width: '50%', flexDirection: 'row', gap: 10, paddingRight: 12 }}><View style={{ width: 14, height: 14, borderRadius: 7, marginTop: 4, backgroundColor: th.dark ? c.dark : c.light }} /><View style={{ flex: 1 }}><T v="label">{c.name}</T><T v="meta" tone="soft">{c.note}</T></View></View>)}</View>;
}
export function ReadingSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useSettings(); const router = useRouter();
  return (
    <Sheet open={open} onClose={onClose} title="Reading">
      <Choice items={[{ key: 'flow', label: 'Quran only' }, { key: 'study', label: 'With translation' }, { key: 'mushaf', label: 'Mushaf page' }]} value={s.readerMode} onChange={(readerMode) => s.set({ readerMode })} />
      <T v="label" tone="soft" style={{ marginTop: 20, marginBottom: 10 }}>Arabic spacing</T><Choice items={[{ key: 'close', label: 'Close' }, { key: 'roomy', label: 'Roomy' }, { key: 'wide', label: 'Wide' }]} value={s.spacing} onChange={(spacing) => s.set({ spacing })} />
      <View style={{ height: 20 }} /><ThemePicker /><View style={{ height: 10 }} />
      <Row title="Tajweed colours" sub="Shows where each rule applies" right={<Toggle label="Tajweed colours" on={s.tajweed} onChange={(tajweed) => s.set({ tajweed })} />} last={s.readerMode === 'mushaf' || s.tajweed} />{s.tajweed ? <ColourKey /> : null}
      {s.readerMode === 'flow' ? <Row title="Arabic size" right={<Stepper label="Arabic size" value={s.arabicSize} min={22} max={56} step={2} onChange={(arabicSize) => s.set({ arabicSize })} />} last /> : s.readerMode === 'study' ? <>
        <Row title="Arabic size" right={<Stepper label="Arabic size" value={s.arabicSize} min={22} max={56} step={2} onChange={(arabicSize) => s.set({ arabicSize })} />} />
        <Row title="Translation" right={<Toggle label="Translation" on={s.showTranslation} onChange={(showTranslation) => s.set({ showTranslation })} />} />
        {s.showTranslation ? <Row title="Translation size" right={<Stepper label="Translation size" value={s.translationSize} min={13} max={26} onChange={(translationSize) => s.set({ translationSize })} />} /> : null}
        <Row title="Word by word" sub="English under every word. Loads each surah once" right={<Toggle label="Word by word" on={s.wordByWord} onChange={(wordByWord) => s.set({ wordByWord })} />} />
        <Row title="Choose translations" sub={`${s.translations.length} shown`} onPress={() => { onClose(); router.push('/translations'); }} last />
      </> : <T v="meta" tone="faint" style={{ marginTop: 4 }}>The mushaf page keeps the fifteen lines of the Madinah print. Choose another view for larger text or translation.</T>}
    </Sheet>
  );
}
