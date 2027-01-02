import { useRouter } from '../../src/ui/go';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useAccount } from '../../src/account/session';
import { findReciter as reciterById } from '../../src/audio/catalogue';
import { ScenePicker } from '../../src/ui/ScenePicker';
import { ColourKey, ThemePicker } from '../../src/reader/ReadingSheet';
import { useLibrary } from '../../src/state/library';
import { useSettings, type Dust } from '../../src/state/settings';
import { useMemory } from '../../src/state/memory';
import { forgetTaste, useListening } from '../../src/audio/player';
import { whatIsKnown } from '../../src/home/useUpNext';
import { whatIsLearned } from '../../src/audio/useForYou';
import { Button, Choice, IconButton, Page, Row, Stepper, T, Tap, Toggle, pane } from '../../src/ui/kit';
import { useLive } from '../../src/design/live';
import { useTheme } from '../../src/design/theme';
import { NameSheet } from '../../src/ui/Greeting';
import { Sheet } from '../../src/ui/Sheet';
import { allowAlerts, refreshAlerts } from '../../src/worship/alerts';

const TIMES = ['05:30', '08:00', '13:00', '17:00', '20:00', '21:30'];
const CREDITS: [string, string, string][] = [
  ['Quran text and script', 'King Fahd Glorious Quran Printing Complex, its Mushaf page fonts, V2 and tajweed edition, and Uthmanic Hafs v3.0. Page fonts by way of Quran.com; text prepared by quran.ws, CC BY 4.0.', 'https://qurancomplex.gov.sa'],
  ['Translations', 'Tanzil.net, and QuranEnc.com for downloads. Each translation belongs to its translator and publisher.', 'https://tanzil.net/trans/'],
  ['Tafsir, word meanings and word timings', 'Quran.com and its contributors.', 'https://quran.com'], ['Recitations', 'Quran.com, EveryAyah.com and MP3Quran.net, with thanks to every reciter.', 'https://mp3quran.net'],
  ['Word roots', 'Quranic Arabic Corpus 0.4 by Kais Dukes, with corrections by mustafa0x. GNU GPL.', 'https://corpus.quran.com'], ['Tajweed marking', 'quran.ws tajweed annotations 0.5, CC BY 4.0.', 'https://github.com/quran-ws/quran-tajweed'],
  ['Recitation checking', 'Tilawa, on-device models and engine. MIT.', 'https://tilawa.dev'], ['Prayer times', 'Adhan by Batoul Apps. MIT.', 'https://github.com/batoulapps/adhan-js'], ['Typefaces', 'Marcellus, Newsreader and Hanken Grotesk. SIL Open Font License.', 'https://openfontlicense.org'],
];
/** Everything the app has learned about this person, in the open, with a way to take it back. */
function Remembered() {
  const s = useSettings(); const facts = useMemory((m) => m.facts); const drop = useMemory((m) => m.drop); useListening((l) => l.log); const habits = [...whatIsLearned(), ...whatIsKnown()]; const th = useTheme();
  return <View><Row title="Learn from what I read and play" sub="Kept on this device" right={<Toggle label="Learn from what I read and play" on={s.learn} onChange={(learn) => s.set({ learn })} />} />{[...habits, `Your reciter is ${reciterById(s.reciter).name}`].map((t) => <Row key={t} title={t} right={<View />} />)}{facts.map((f) => <Row key={f} title={f} sub="You told the assistant" right={<IconButton name="close" size={16} color={th.faint} label={`Forget: ${f}`} onPress={() => drop(f)} />} />)}
    {habits.length ? null : <T tone="soft" style={{ marginTop: 14 }}>Listen for a little while, and your favourites will show here and on Home.</T>}<Button kind="danger" title="Forget these habits" style={{ marginTop: 18 }} onPress={() => { forgetTaste(); useLibrary.setState({ reads: [] }); }} /><T v="meta" tone="faint" style={{ marginTop: 14 }}>When you ask the assistant something, these lines may be sent with your question to the free AI service that answers it.</T></View>;
}
/** Shown only when the owner published several designs and lets readers choose between them. */
function Designs() { const s = useSettings(); const th = useTheme(); const season = useLive((l) => l.look?.season); if (!season?.choice || !s.seasonal) return null; const all: [string, string][] = [['', 'Follows the calendar'], ...Object.entries(season.themes).map(([k, v]) => [k, v.name] as [string, string])]; return <View style={{ marginTop: 14 }}><T v="label" tone="soft" style={{ marginBottom: 10 }}>Design</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 8 }}>{all.map(([k, n]) => { const on = s.design === k; return <Tap key={k} onPress={() => s.set({ design: k })} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={n} style={{ minHeight: 44, paddingHorizontal: 15, borderRadius: 22, justifyContent: 'center', borderWidth: 1, borderColor: on ? th.gold : th.line }}><T v="label" style={{ color: on ? th.gold : th.soft }}>{n}</T></Tap>; })}</View></View>; }
export default function Settings() {
  const me = useAccount((x) => x.me); const th = useTheme(); const s = useSettings(); const router = useRouter(); const [sheet, setSheet] = useState<'you' | 'look' | 'reading' | 'listening' | 'about' | 'credits' | 'clear' | 'memory' | 'colours' | null>(null); const [note, setNote] = useState(''); const [naming, setNaming] = useState(false);
  const away = (to: Parameters<typeof router.push>[0]) => { setSheet(null); router.push(to); };
  const remind = async (t: string) => { if (t === 'off') { s.set({ reminder: null }); void refreshAlerts(); return; } if (!(await allowAlerts())) { setNote('Notifications are off for Suhuf. Turn them on in your phone settings.'); return; } setNote(''); s.set({ reminder: t }); void refreshAlerts(); };
  return (
    <View style={{ flex: 1 }}><Page title="Settings">
      <View style={[pane(th), { marginTop: 10, paddingHorizontal: 20, paddingVertical: 5, width: '100%', maxWidth: 680, alignSelf: 'center' }]}>
        <Row icon="people" title={s.name || 'Your name'} sub={me ? me.email : 'Name and account'} onPress={() => setSheet('you')} />
        <Row icon="settings" title="Look" sub="Colours and background" onPress={() => setSheet('look')} />
        <Row icon="text" title="Reading" sub="Tajweed, translation and reminder" onPress={() => setSheet('reading')} />
        <Row icon="listen" title="Listening" sub={reciterById(s.reciter).name} onPress={() => setSheet('listening')} />
        <Row icon="hifz" title="Memorising" sub="Your progress and mistakes" onPress={() => router.push('/hifz')} />
        <Row icon="bookmark" title="Bookmarks and notes" onPress={() => router.push('/saved')} />
        <Row icon="today" title="Prayer times and Qibla" onPress={() => router.push('/worship')} />
        <Row icon="study" title="Ask a question" onPress={() => router.push('/study')} />
        <Row icon="more" title="About and privacy" onPress={() => setSheet('about')} last />
      </View>
    </Page>
      <NameSheet open={naming} onClose={() => setNaming(false)} />
      <Sheet open={sheet === 'you'} onClose={() => setSheet(null)} title="You"><Row title={s.name || 'Your name'} sub={s.name ? 'How the app greets you' : 'Add it, and the app greets you by name'} onPress={() => { setSheet(null); setNaming(true); }} /><Row title={me ? me.email : 'Account'} sub={me ? 'Signed in' : 'Sign in or create one, to join groups'} onPress={() => away('/account')} /><Row title="Groups" sub="Memorise with family and friends" onPress={() => away('/groups')} last /></Sheet>
      <Sheet open={sheet === 'look'} onClose={() => setSheet(null)} title="Look" tall><ThemePicker /><View style={{ height: 22 }} /><T v="label" tone="soft" style={{ marginBottom: 10 }}>Background</T><ScenePicker /><Designs /><Row title="Special designs" sub="Looks for Ramadan, Eid and other days" right={<Toggle label="Special designs" on={s.seasonal} onChange={(seasonal) => s.set({ seasonal })} />} /><Row title="Background while reading" sub="Kept faint, so the Quran text stays clear" right={<Toggle label="Background while reading" on={s.sceneInReader} onChange={(sceneInReader) => s.set({ sceneInReader })} />} last /><View style={{ height: 14 }} /><T v="label" tone="soft" style={{ marginBottom: 10 }}>Gold dust</T><Choice<Dust> items={[{ key: 'full', label: 'Full' }, { key: 'quiet', label: 'Quiet' }, { key: 'off', label: 'Off' }]} value={s.dust} onChange={(dust) => s.set({ dust })} /><View style={{ height: 8 }} /><Row title="Opening in gold" sub="Shown when the app starts" right={<Toggle label="Opening in gold" on={s.splash} onChange={(splash) => s.set({ splash })} />} /><Row title="Touch feedback" right={<Toggle label="Touch feedback" on={s.haptics} onChange={(haptics) => s.set({ haptics })} />} last /></Sheet>
      <Sheet open={sheet === 'reading'} onClose={() => setSheet(null)} title="Reading"><Row title="Tajweed colours" sub="Colours the letters by how they are recited" right={<Toggle label="Tajweed colours" on={s.tajweed} onChange={(tajweed) => s.set({ tajweed })} />} /><Row title="What the colours mean" onPress={() => setSheet('colours')} /><Row title="Reading view" sub={{ flow: 'Quran only', study: 'With translation', mushaf: 'Mushaf page' }[s.readerMode]} onPress={() => s.set({ readerMode: s.readerMode === 'flow' ? 'study' : s.readerMode === 'study' ? 'mushaf' : 'flow' })} /><Row title="Translations" sub={`${s.translations.length} shown`} onPress={() => away('/translations')} /><Row title="Pages each day" sub="A gentle aim, nothing more" right={<Stepper label="Pages each day" value={s.dailyPages} min={1} max={40} onChange={(dailyPages) => s.set({ dailyPages })} />} last /><T v="label" tone="soft" style={{ marginTop: 16, marginBottom: 10 }}>Daily reminder</T><Choice items={[{ key: 'off', label: 'Off' }, ...TIMES.map((t) => ({ key: t, label: t }))]} value={s.reminder ?? 'off'} onChange={(t) => void remind(t)} />{note ? <T tone="error" style={{ marginTop: 10 }}>{note}</T> : null}</Sheet>
      <Sheet open={sheet === 'listening'} onClose={() => setSheet(null)} title="Listening"><Row title="Reciters and playlists" onPress={() => away('/listen')} /><Row title="Reciter" sub={reciterById(s.reciter).name} onPress={() => away('/reciters')} /><Row title="What Suhuf remembers" sub={s.learn ? 'What you read, hear and find hard, to suggest what is next' : 'Off'} onPress={() => setSheet('memory')} /><Row title="Best quality" sub="Turn off to use less data, where a smaller file exists" right={<Toggle label="Best quality" on={s.highQuality} onChange={(highQuality) => s.set({ highQuality })} />} /><Row title="Offline recitations" onPress={() => away('/downloads')} last /></Sheet>
      <Sheet open={sheet === 'about'} onClose={() => setSheet(null)} title="About and privacy"><Row title="Premium" sub="Extras, free while we are testing" onPress={() => away('/premium')} /><Row title="Backup AI" sub="A second free service answers when the first is full. It may keep questions to improve its models" right={<Toggle label="Backup AI" on={s.wideAI} onChange={(wideAI) => s.set({ wideAI })} />} /><Row title="Sources and thanks" onPress={() => setSheet('credits')} /><Row title="Clear reading history" onPress={() => setSheet('clear')} last /><T v="meta" tone="faint" style={{ marginTop: 30 }}>Suhuf 1.0.0. No advertising and no tracking. What you read, write and recite stays on this device. If you join a group, it sees your name, how much of its passage you hold, and what you choose to share. Questions you ask the assistant, with what the app is showing and anything you told it to remember, go to open AI models run by OVHcloud in Europe, sometimes through our server. When those are full and Backup AI is on, the question goes to Kilo’s free models instead, without what you asked to be remembered; the companies behind them may keep it.</T></Sheet>
      <Sheet open={sheet === 'credits'} onClose={() => setSheet(null)} title="Sources and thanks" tall>{CREDITS.map(([t, d, u], i) => <Row key={t} title={t} sub={d} onPress={() => void Linking.openURL(u)} last={i === CREDITS.length - 1} />)}</Sheet>
      <Sheet open={sheet === 'colours'} onClose={() => setSheet(null)} title="Tajweed colours"><ColourKey /></Sheet>
      <Sheet open={sheet === 'memory'} onClose={() => setSheet(null)} title="What Suhuf remembers"><Remembered /></Sheet>
      <Sheet open={sheet === 'clear'} onClose={() => setSheet(null)} title="Clear reading history?"><T tone="soft">Gilded pages, places you have been and your last page will be removed. Bookmarks, notes and memorisation stay.</T><Button kind="danger" title="Clear history" style={{ marginTop: 18 }} onPress={() => { useLibrary.getState().clearHistory(); setSheet(null); }} /></Sheet>
    </View>
  );
}
