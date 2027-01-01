import { useRouter } from '../src/ui/go';
import { View } from 'react-native';
import { firstAyahOfPage } from '../src/data/quran';
import { Bar } from '../src/home/Home';
import { useKhatm, useKhatmPlan } from '../src/state/khatm';
import { Button, Choice, Page, Row, T, TextLink } from '../src/ui/kit';
import { useState } from 'react';
export default function Khatm() {
  const router = useRouter(); const k = useKhatmPlan(); const { begin, end, days } = useKhatm(); const [n, setN] = useState(30); const [sure, setSure] = useState(false);
  if (!k) return <Page back title="Finish the Quran" refSpace={40}><T v="display" style={{ marginTop: 14 }}>How long would you like?</T><T tone="soft" style={{ marginTop: 8, marginBottom: 22 }}>The app works out how many pages to read each day, and adjusts if you miss some.</T><Choice items={[{ key: 7, label: '7 days' }, { key: 15, label: '15 days' }, { key: 30, label: '30 days' }, { key: 60, label: '2 months' }, { key: 90, label: '3 months' }, { key: 180, label: '6 months' }, { key: 365, label: 'A year' }]} value={n} onChange={setN} /><T style={{ marginVertical: 22 }}>About {Math.ceil(604 / n)} {Math.ceil(604 / n) === 1 ? 'page' : 'pages'} a day.</T><Button title="Begin today" onPress={() => begin(n)} style={{ minHeight: 54 }} /></Page>;
  const left = Math.max(0, k.goal - k.todayDone);
  return <Page back title="Finish the Quran" refSpace={40}><T tone="soft" style={{ marginTop: 14 }}>{k.late && !k.done ? 'The time has passed, but you can keep going' : `Day ${k.dayNo} of ${days}`}</T><T v="display" style={{ marginBottom: 18 }}>{k.done ? 'You finished the Quran' : left ? `${left} ${left === 1 ? 'page' : 'pages'} left today` : 'Done for today'}</T><Bar value={k.read / 604} /><T tone="soft" style={{ marginTop: 10, marginBottom: 24 }}>{k.read} of 604 pages</T>
    {k.done ? <Button title="Begin again" onPress={() => begin(days)} style={{ minHeight: 54 }} /> : <Button title={`Read page ${k.next}`} onPress={() => router.push(`/read?ayah=${firstAyahOfPage(k.next)}`)} style={{ minHeight: 54 }} />}
    <View style={{ marginTop: 18 }}><Row title="Today’s aim" right={<T>{k.goal} pages</T>} /><Row title="Read today" right={<T>{k.todayDone} pages</T>} /><Row title="Days left" right={<T>{k.left}</T>} last /></View><T v="meta" tone="faint" style={{ marginTop: 12, marginBottom: 20 }}>A page counts once it has been open for twenty seconds.</T>{sure ? <Button kind="danger" title="Yes, stop this plan" onPress={() => { end(); setSure(false); }} /> : <TextLink title="Stop this plan" onPress={() => setSure(true)} />}</Page>;
}
