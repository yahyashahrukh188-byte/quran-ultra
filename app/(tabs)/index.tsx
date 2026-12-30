import { Redirect, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { play, resume, useListening, usePlayer } from '../../src/audio/player';
import { findReciter as reciterById } from '../../src/audio/catalogue';
import { JUZ, SURAHS, indexOfKey, pageOf, refOf, surahOf } from '../../src/data/quran';
import { DAILY, TOPICS } from '../../src/data/topics';
import { translationSync } from '../../src/data/translations';
import { Atmosphere } from '../../src/design/Atmosphere';
import { F, GUTTER, MEASURE, sp, useTheme } from '../../src/design/theme';
import { isDue } from '../../src/hifz/schedule';
import { BookmarkButton } from '../../src/reader/AyahSheet';
import { QuranText } from '../../src/reader/QuranText';
import { useHifz } from '../../src/state/hifz';
import { today, useLibrary } from '../../src/state/library';
import { useSettings } from '../../src/state/settings';
import { fly } from '../../src/ui/Flight';
import { GildedEdge } from '../../src/ui/GildedEdge';
import { Icon } from '../../src/ui/Icon';
import { Greeting } from '../../src/ui/Greeting';
import { Rings, ringColors, useToday } from '../../src/ui/Rings';
import { Sheet } from '../../src/ui/Sheet';
import { Button, IconButton, Row, Rule, Section, Stepper, T, Tap, TextLink, TAB_SPACE } from '../../src/ui/kit';
import { clock, hijri, nextPrayer, until } from '../../src/worship/prayer';

export default function Home() { const welcomed = useSettings((s) => s.welcomed); return welcomed ? <Today /> : <Redirect href="/welcome" />; }
function Today() {
  const th = useTheme(); const router = useRouter(); const ins = useSafeAreaInsets(); const { width, height } = useWindowDimensions(); const pad = Math.max(GUTTER, (width - 860) / 2); const wide = width >= 760;
  const lib = useLibrary(); const s = useSettings(); const portions = useHifz((x) => x.portions); const heard = useListening((x) => x.recent[0]); const now = usePlayer();
  const [clockNow, setNow] = useState(new Date()); useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);
  const at = lib.lastRead?.ayah ?? 0; const sur = surahOf(at); const ref = refOf(at); const d = today(); const h = hijri(clockNow, s.hijriOffset);
  const prayer = useMemo(() => nextPrayer(clockNow, s), [clockNow, s]); const due = portions.filter((p) => isDue(p, d)).length;
  const daily = indexOfKey(DAILY[Math.floor(clockNow.getTime() / 86400000 - clockNow.getTimezoneOffset() / 1440) % DAILY.length])!;
  const y = useSharedValue(0); const scroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; }); const drift = useAnimatedStyle(() => ({ transform: [{ translateY: -y.value * 0.45 }] }));
  const hour = clockNow.getHours(); const goals = useToday(); const [aims, setAims] = useState(false); const marks = lib.bookmarks.slice(0, 3);
  const listenTitle = now.surah ? SURAHS[now.surah - 1].name : heard ? SURAHS[heard.surah - 1].name : 'Al-Fātiḥah'; const listenBy = reciterById(now.surah ? now.reciter : heard?.reciter ?? s.reciter).name;
  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0 }, drift]}><Atmosphere height={Math.min(height, 760)} light={[0.78, 0.13]} reach={0.62} density={0.75} /></Animated.View>
      <Animated.ScrollView onScroll={scroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, paddingTop: ins.top + 8, paddingBottom: ins.bottom + TAB_SPACE + (now.surah ? 60 : 0) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
          <View style={{ flex: 1 }}><T v="heading" style={{ fontSize: 17 }}>Quran Ultra</T></View>
          <IconButton name="bookmark" label="Bookmarks and notes" onPress={() => router.push('/saved')} /><IconButton name="search" label="Search" onPress={() => router.push('/search')} /><IconButton name="settings" label="Settings" onPress={() => router.push('/settings')} style={{ marginRight: -10 }} />
        </View>
        <View style={{ paddingTop: sp(4), flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}><View style={{ flex: 1 }}><Greeting /></View><T v="meta" tone="soft" style={{ paddingBottom: 9 }}>{h.day} {h.monthName}</T></View>
        <Tap scale={0.99} onPress={() => setAims(true)} accessibilityLabel={`Today. ${goals.map((g) => `${g.name}, ${g.text}`).join('. ')}. Change your aims`} style={{ flexDirection: 'row', alignItems: 'center', gap: 24, marginTop: sp(6) }}>
          <Rings goals={goals} size={wide ? 156 : 132} />
          <View style={{ flex: 1, gap: 13 }}>{goals.map((g, i) => <View key={g.id} style={{ flexDirection: 'row', gap: 11 }}><View style={{ width: 3, borderRadius: 2, backgroundColor: ringColors(th.dark)[i] }} /><View><T v="label">{g.name}</T><T v="meta" tone="soft">{g.text}</T></View></View>)}</View>
        </Tap>
        <View style={{ paddingTop: sp(8), maxWidth: MEASURE }}>
          <T v="heading">{lib.lastRead ? 'Where you stopped' : 'Begin with the Opening'}</T>
          <Tap scale={0.99} onPress={() => router.push(`/read?ayah=${at}`)} accessibilityLabel={`Continue reading ${sur.name}, ayah ${ref.ayah}`} style={{ marginTop: sp(4) }}>
            <QuranText ayah={at} size={wide ? 38 : 30} lines={4} style={{ textAlign: 'right' }} />
          </Tap>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: sp(5) }}>
            <Button title={lib.lastRead ? 'Continue reading' : 'Start reading'} onPress={() => router.push(`/read?ayah=${at}`)} />
            <T tone="soft" style={{ flex: 1 }}>{sur.name} {ref.surah}:{ref.ayah}</T>
          </View>
        </View>
        <View style={{ marginTop: sp(9) }}>
          <GildedEdge read={lib.readPages} page={pageOf(at)} height={40} onPage={(p) => router.push(`/read?key=${firstKey(p)}`)} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}><T v="meta" tone="soft">{Object.keys(lib.readPages).length ? `${Object.keys(lib.readPages).length} pages gilded so far` : 'Every page you read turns gold'}</T><T v="meta" tone="soft">Page {pageOf(at)} of 604</T></View>
        </View>

        <View style={{ flexDirection: 'row', marginTop: sp(9), borderTopWidth: 1, borderBottomWidth: 1, borderColor: th.line }}>
          <Tap style={{ flex: 1.25, paddingVertical: 18, paddingRight: 16, justifyContent: 'space-between', gap: 26 }} onPress={() => { if (now.surah) { if (!now.playing) resume(); } else void play(heard?.ayah ?? 0, { reciter: heard?.reciter }); router.push('/player'); }} accessibilityLabel={`${now.surah || heard ? 'Continue listening' : 'Listen'}, ${listenTitle}, ${listenBy}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="meta" tone="soft">{now.playing ? 'Playing now' : heard ? 'Continue listening' : 'Listen'}</T><Icon name="listen" size={18} color={th.gold} /></View>
            <View><T v="title" numberOfLines={2}>{listenTitle}</T><T v="meta" tone="soft" numberOfLines={2} style={{ marginTop: 3 }}>{listenBy}</T></View>
          </Tap>
          <View style={{ width: 1, backgroundColor: th.line }} />
          <View style={{ flex: 1 }}>
            <Tap style={{ paddingVertical: 16, paddingLeft: 16, gap: 3 }} onPress={() => router.push('/worship')} accessibilityLabel={prayer ? `Next prayer ${prayer.name} at ${clock(prayer.at)}` : 'Set up prayer times'}>
              <T v="meta" tone="soft">{prayer ? until(prayer.at, clockNow) : 'Prayer times'}</T><T v="heading">{prayer ? `${prayer.name}, ${clock(prayer.at)}` : 'Set your place'}</T></Tap>
            <Rule />
            <Tap style={{ paddingVertical: 16, paddingLeft: 16, gap: 3 }} onPress={() => router.push('/hifz')} accessibilityLabel={`Memorisation, ${due} to review`}>
              <T v="meta" tone="soft">Memorisation</T><T v="heading">{due ? `${due} to go over` : portions.length ? 'Nothing due' : 'Start a passage'}</T></Tap>
          </View>
        </View>

        <Tap onPress={() => router.push('/study')} accessibilityLabel="Ask the study companion" style={{ marginTop: sp(6), minHeight: 56, borderRadius: 10, borderWidth: 1, borderColor: th.line, backgroundColor: th.dark ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.4)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 }}><Icon name="study" size={20} color={th.gold} /><T tone="soft" style={{ flex: 1 }}>Ask about an ayah, a word or a theme</T></Tap>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>{([['people', 'Groups', 'Memorise together', '/groups'], ['beads', 'Tasbih', 'Count your dhikr', '/tasbih']] as const).map(([icon, title, sub, to]) => <Tap key={to} onPress={() => router.push(to)} accessibilityLabel={`${title}. ${sub}`} style={{ flex: 1, borderRadius: 10, borderWidth: 1, borderColor: th.line, padding: 16, gap: 10 }}><Icon name={icon} size={21} color={th.gold} /><View><T v="heading">{title}</T><T v="meta" tone="soft">{sub}</T></View></Tap>)}</View>

        <Section title={hour < 12 ? 'An ayah for the morning' : hour < 18 ? 'An ayah for today' : 'An ayah for the evening'} action={<BookmarkButton ayah={daily} size={21} />}>
          <Tap scale={0.99} onPress={() => router.push(`/ayah?i=${daily}`)} accessibilityLabel={`Open ${surahOf(daily).name} ${refOf(daily).ayah}`}>
            <QuranText ayah={daily} size={26} /><T v="read" tone="soft" style={{ marginTop: 10 }}>{translationSync(s.translations.find((x) => translationSync(x) && x !== 'translit') ?? 'hilali')![daily]}</T><T v="meta" tone="faint" style={{ marginTop: 8 }}>{surahOf(daily).name} {refOf(daily).surah}:{refOf(daily).ayah}</T></Tap>
        </Section>

        <Section title="Bookmarks" action={marks.length ? <TextLink title={`See all ${lib.bookmarks.length}`} onPress={() => router.push('/saved')} /> : undefined}>{marks.length ? marks.map((b, i) => <Row key={b.ayah} icon="bookmark" title={`${surahOf(b.ayah).name}, ayah ${refOf(b.ayah).ayah}`} sub={b.collection} onPress={() => router.push(`/read?ayah=${b.ayah}`)} last={i === marks.length - 1} />) : <T tone="soft">Hold any ayah while reading, then touch the ribbon. It will be kept here.</T>}</Section>

        <Section title="Often returned to"><View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 }}>{(clockNow.getDay() === 5 ? [18, 36, 67, 55, 56, 112] : [36, 67, 18, 55, 56, 112]).map((n) => <Quick key={n} n={n} cols={wide ? 6 : 3} />)}</View></Section>

        <Section title="Explore" action={<TextLink title="Word roots" onPress={() => router.push('/roots')} />}>
          {TOPICS.slice(0, 6).map((t, i) => <Tap key={t.id} onPress={() => router.push(`/topic/${t.id}`)} style={{ flexDirection: 'row', alignItems: 'baseline', paddingVertical: 13, gap: 14, borderTopWidth: i ? 1 : 0, borderTopColor: th.line }} accessibilityLabel={`${t.title}. ${t.line}`}><T v="heading" style={{ width: 142 }}>{t.title}</T><T v="meta" tone="soft" style={{ flex: 1 }}>{t.line}</T></Tap>)}
        </Section>
        <Section title="Jump to a juz"><View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>{JUZ.map((i, n) => <Tap key={n} onPress={() => router.push(`/read?ayah=${i}`)} accessibilityLabel={`Juz ${n + 1}`} style={{ width: `${100 / (wide ? 15 : 6)}%`, height: 46, alignItems: 'center', justifyContent: 'center' }}><T v="strong" tone={pageOf(i) <= pageOf(at) && lib.lastRead && (JUZ[n + 1] ?? 6236) > at ? 'gold' : 'soft'} style={{ fontVariant: ['lining-nums', 'tabular-nums'] }}>{n + 1}</T></Tap>)}</View></Section>
      </Animated.ScrollView>
      <Sheet open={aims} onClose={() => setAims(false)} title="Your aims for each day"><Row title="Read" sub="Pages of the mushaf" right={<Stepper label="Pages" value={s.dailyPages} min={1} max={40} onChange={(dailyPages) => s.set({ dailyPages })} />} /><Row title="Listen" sub="Minutes of recitation" right={<Stepper label="Minutes" value={s.dailyMinutes} min={5} max={240} step={5} onChange={(dailyMinutes) => s.set({ dailyMinutes })} />} /><Row title="Memorise" sub="Whatever is due to be gone over" onPress={() => { setAims(false); router.push('/hifz'); }} last /><T v="meta" tone="faint" style={{ marginTop: 10 }}>The circles close as you go and begin again at midnight. A page counts after twenty seconds. Nothing is lost if you miss a day.</T></Sheet>
    </View>
  );
}
import { firstAyahOfPage, keyOf } from '../../src/data/quran';
const firstKey = (p: number) => keyOf(firstAyahOfPage(p));
function Quick({ n, cols }: { n: number; cols: number }) {
  const router = useRouter(); const ref = useRef<ComponentRef<typeof View>>(null); const s = SURAHS[n - 1];
  return <Tap onPress={() => fly(ref, s.ar, { size: 25, toY: 120, toSize: 44 }, () => router.push(`/read?ayah=${s.first}`))} accessibilityLabel={`Surah ${s.name}`} style={{ width: `${100 / cols}%`, padding: 6 }}><View style={{ paddingVertical: 8 }}><View ref={ref} collapsable={false} style={{ alignSelf: 'flex-start' }}><T v="arabic" style={{ fontFamily: F.quran, fontSize: 25, lineHeight: 48 }}>{s.ar}</T></View><T v="meta" tone="soft">{s.name}</T></View></Tap>;
}
