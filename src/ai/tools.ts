import { YOURS, liking } from '../audio/liking';
import { findReciter, loadCatalogue } from '../audio/catalogue';
import { downloadAll, downloadSurah, missing, useDownloads } from '../audio/downloads';
import { useListening, usePlayer } from '../audio/player';
import { forYou } from '../audio/foryou';
import { knownNow, whatIsKnown } from '../home/useUpNext';
import { upNext } from '../home/upnext';
import { tasteNow, whatIsLearned } from '../audio/useForYou';
import { SURAHS, keyOf, matchSurahs, parseReference, refOf, surahOf } from '../data/quran';
import { TAFSIRS, tafsir } from '../data/quranCom';
import { searchMeaning, searchReady, searchText } from '../data/search';
import { loadTranslation } from '../data/translations';
import { best, streak } from '../state/insights';
import { useHifz } from '../state/hifz';
import { plan as khatmPlan, useKhatm } from '../state/khatm';
import { today, useLibrary } from '../state/library';
import { useMemory } from '../state/memory';
import { useSettings } from '../state/settings';
import { clock, hijri, nextPrayer, timesFor, PRAYERS } from '../worship/prayer';
import { ACTION_TOOLS, isAction, runAction, voice, type Done } from './actions';
import { known, pointed, type Source } from './companion';

type In = Record<string, unknown>; const str = (description?: string) => ({ type: 'string', ...(description ? { description } : {}) }); const many = (description: string) => ({ type: 'array', items: { type: 'string' }, description });
const tool = (name: string, description: string, properties: object = {}, required?: string[]) => ({ name, description, input_schema: { type: 'object', properties, ...(required ? { required } : {}) } });
/** Tools that find things out. Their answers go back to the model, which then carries on. */
export const LOOK_TOOLS = [
  tool('search_quran', 'Find ayahs by meaning or by words. Use several short, different searches at once.', { queries: many('2 to 5 short searches in plain English or Arabic') }, ['queries']),
  tool('read_ayahs', 'Read ayahs you know are relevant, with translation, and tafsir of Ibn Kathir when asked.', { ayahs: many('Such as 12:4, 28:7-13 or Al-Asr'), tafsir: { type: 'boolean', description: 'Also read the tafsir of the first two' } }, ['ayahs']),
  tool('suggest_recitations', 'Good recitations for this person, from the reciters they like and what they have not heard yet. Use it whenever they ask what to listen to or for something by a reciter they like, then offer two or three with the reason given.'),
  tool('look_at_app', 'See what the reader has: progress, streak, memorising plans and what is due, bookmarks, notes, playlists, downloads, prayer times.'),
] as const;
export const MORE_TOOLS = [
  tool('remember', 'Keep one lasting fact about the reader, in a short sentence.', { fact: str() }, ['fact']),
  tool('forget', 'Remove a remembered fact.', { fact: str() }, ['fact']),
  tool('download_recitation', 'Save a surah, or everything by a reciter, to play without a connection.', { surahs: many('Surah names, or "all"'), reciter: str('Leave out for the current one') }, ['surahs']),
  tool('make_playlist', 'Make a playlist of surahs.', { name: str(), surahs: many('Surah names in order'), reciter: str() }, ['name', 'surahs']),
  tool('finish_quran_plan', 'Start a plan to read the whole Quran in a number of days, or stop it with 0.', { days: { type: 'integer', minimum: 0, maximum: 730 } }, ['days']),
  tool('remove_plan', 'Remove a memorising plan by name.', { name: str() }, ['name']),
  tool('remove_bookmark', 'Remove a bookmark.', { ayah: str('surah:ayah') }, ['ayah']),
] as const;
export const ALL_TOOLS = [...ACTION_TOOLS, ...MORE_TOOLS, ...LOOK_TOOLS].map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.input_schema } }));
export const looks = (name: string) => LOOK_TOOLS.some((t) => t.name === name);
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' ? v.split(/\s*[,;]\s*/) : []).map((x) => x.trim()).filter(Boolean);
const find = (t: string) => { const m = matchSurahs(t.replace(/\b(surah|surat|sura)\b/gi, '').trim())[0]; if (m) return m.n; const r = parseReference(t); return r ? refOf(r.ayah).surah : null; };
const range = (t: string): number[] => { const p = pointed(/^\d/.test(t) ? t : `surah ${t.replace(/^surah\s+/i, '')}`); if (p.length) return p; const r = parseReference(t); return r ? [r.ayah] : []; };

async function lay(ayahs: number[]): Promise<string> { const t = await loadTranslation('hilali'); return [...new Set(ayahs)].map((i) => `${keyOf(i)} (${surahOf(i).name}): ${t?.[i] ?? ''}`).join('\n').slice(0, 9000); }
/** What is on in the app right now, so "play it slower" or "explain this ayah" makes sense. */
export function around(): string {
  const s = useSettings.getState(); const l = useLibrary.getState(); const p = usePlayer.getState(); const d = new Date(); const h = hijri(d, s.hijriOffset); const facts = useMemory.getState().facts; const plans = useHifz.getState().plans.map((x) => x.name).slice(0, 5);
  return [`Time: ${d.toLocaleString('en', { weekday: 'long', hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'long', year: 'numeric' })}, Hijri ${h.day} ${h.monthName} ${h.year}`, `Theme ${s.theme}, background ${s.scene}, reading view ${s.readerMode}, Arabic size ${s.arabicSize}, speed ${s.rate}, pause after each ayah ${s.gap ? 'on' : 'off'}`, `Reciter: ${findReciter(s.reciter).name}`, ...(() => { const l = useListening.getState(); const m = Object.keys(l.liked).filter((id) => liking(l.liked, id) >= YOURS).sort((a, b) => liking(l.liked, b) - liking(l.liked, a)).slice(0, 3); return m.length ? [`Reciters they like most: ${m.map((id) => findReciter(id).name).join(', ')}`] : []; })(), l.lastRead ? `Last read: ${surahOf(l.lastRead.ayah).name} ${keyOf(l.lastRead.ayah)}` : 'Has not started reading yet', p.surah ? `${p.playing ? 'Playing' : 'Paused at'}: ${SURAHS[p.surah - 1].name}${p.ayah !== null ? ` ${keyOf(p.ayah)}` : ''}, ${findReciter(p.reciter).name}` : 'Nothing is playing', `Memorising: ${plans.join(', ') || 'nothing yet'}`, `Daily goal: ${s.dailyPages} pages`, `What would help them most now: ${upNext(knownNow()).map((n) => `${n.title} (${n.why})`).join('; ') || 'nothing in particular'}`, ...(() => { const m = knownNow().mistakes.slice(0, 5); return m.length ? [`Words they keep missing: ${m.map((x) => `${keyOf(x.ayah)} word ${x.word + 1}, ${x.times} times`).join('; ')}`] : []; })(), [...whatIsLearned(), ...whatIsKnown(), ...facts].length ? `What you remember about this person:\n${[...whatIsLearned(), ...whatIsKnown(), ...facts].map((f) => `- ${f}`).join('\n')}` : 'You remember nothing about this person yet'].join('\n');
}
/** Runs one tool. `seen` is what the model reads; `done` is what the person sees. */
export async function runTool(name: string, i: In, note: (s: Source) => void): Promise<{ seen: string; done?: Done }> {
  if (isAction(name)) { const done = await runAction(name, i); return { seen: `Done. ${done.text}`, done }; }
  if (name === 'search_quran') { await searchReady(); const q = list(i.queries).slice(0, 5); const hits = q.flatMap((x) => [...known(x).slice(0, 5), ...searchMeaning(x, 5).map((h) => h.ayah), ...searchText(x, ['hilali', 'sahih'], 3).map((h) => h.ayah)]); note({ kind: 'search', title: 'Meaning search', detail: q.join(', ') }); return { seen: hits.length ? await lay(hits.slice(0, 28)) : 'Nothing was found. Try other words.' }; }
  if (name === 'read_ayahs') {
    const a = list(i.ayahs).flatMap(range).slice(0, 40); if (!a.length) return { seen: 'Those ayahs do not exist. Check the numbers.' }; let seen = await lay(a); const src = TAFSIRS[0];
    if (i.tafsir) for (const x of [a[0], a[Math.floor(a.length / 2)]].filter((v, n, z) => z.indexOf(v) === n)) try { const p = await tafsir(src.id, keyOf(x)); note({ kind: 'tafsir', title: src.name, detail: `On ${keyOf(x)}`, ayah: x, tafsir: src.id }); seen += `\n\nTAFSIR ${src.name} on ${p.covers[0]}\n${p.blocks.map((b) => b.text).join('\n').slice(0, 3200)}`; } catch { seen += '\n\nThe tafsir could not be reached.'; } return { seen };
  }
  if (name === 'suggest_recitations') { await loadCatalogue().catch(() => {}); const f = forYou(tasteNow(true)); return { seen: f?.picks.length ? `${f.sure ? 'Their favourite is' : 'Their chosen reciter is'} ${f.who.name}.\n${f.picks.map((p) => `- ${SURAHS[p.surah - 1].name} by ${p.reciter.name}: ${p.why}`).join('\n')}` : 'Nothing to suggest yet.' }; }
  if (name === 'look_at_app') {
    const l = useLibrary.getState(); const h = useHifz.getState(); const d = today(); const s = useSettings.getState(); const active = (x: string) => !!l.days[x]?.length || (l.listened[x] ?? 0) > 60; const k = useKhatm.getState(); const q = k.start ? khatmPlan(k.start, k.days, l.days) : null; const t = timesFor(new Date(), s); const n = nextPrayer(new Date(), s); const dl = Object.keys(useDownloads.getState().done);
    return { seen: [`Today: ${l.days[d]?.length ?? 0} of ${s.dailyPages} pages read, ${Math.round((l.listened[d] ?? 0) / 60)} minutes listened`, `Days in a row: ${streak(active, d)}. Longest: ${best([...new Set([...Object.keys(l.days), ...Object.keys(l.listened)])].filter(active))}. Pages read in all: ${Object.values(l.days).reduce((x, p) => x + p.length, 0)}`, q ? `Finishing the Quran: day ${q.dayNo} of ${k.days}, ${q.read} of 604 pages, ${q.goal} pages needed today` : 'No plan to finish the Quran', `Memorising: ${h.plans.map((p) => `${p.name}, ${p.queue.length} portions still to begin`).join('; ') || 'no plan'}. Due for review now: ${h.portions.filter((p) => p.due <= d).map((p) => `${keyOf(p.from)} to ${keyOf(p.to)}`).slice(0, 8).join(', ') || 'nothing'}`, `Places that slipped lately: ${[...new Set(h.takes.slice(0, 5).flatMap((x) => x.slips.map((y) => keyOf(y.ayah))))].slice(0, 10).join(', ') || 'none recorded'}`, `Bookmarks: ${l.bookmarks.slice(0, 12).map((b) => `${keyOf(b.ayah)}${b.collection !== 'Saved' ? ` (${b.collection})` : ''}`).join(', ') || 'none'}`, `Notes: ${Object.entries(l.notes).slice(0, 5).map(([a, x]) => `${keyOf(Number(a))}: ${x.text.slice(0, 80)}`).join('; ') || 'none'}`, `Playlists: ${useListening.getState().playlists.map((p) => p.name).join(', ') || 'none'}`, `Saved for offline: ${dl.slice(0, 12).map((x) => { const c = x.lastIndexOf('/'); return `${SURAHS[Number(x.slice(c + 1)) - 1].name} by ${findReciter(x.slice(0, c)).name}`; }).join(', ') || 'nothing'}`, t && s.place ? `Prayer times in ${s.place.name}: ${PRAYERS.map((p) => `${p.name} ${clock(t[p.id])}`).join(', ')}. Next: ${n?.name ?? ''}` : 'Prayer times: no city chosen yet'].join('\n') };
  }
  if (name === 'remember') { const f = String(i.fact ?? '').trim(); if (!f) throw new Error('Nothing to remember was given.'); useMemory.getState().keep(f); return { seen: 'Kept.', done: { text: `I’ll remember: ${f}`, memory: f } }; }
  if (name === 'forget') { const f = String(i.fact ?? '').toLowerCase(); const m = useMemory.getState().facts.find((x) => x.toLowerCase().includes(f) || f.includes(x.toLowerCase())); if (!m) return { seen: 'That was not remembered.' }; useMemory.getState().drop(m); return { seen: 'Forgotten.', done: { text: `Forgotten: ${m}` } }; }
  if (name === 'download_recitation') {
    await loadCatalogue().catch(() => {}); const r = i.reciter ? await voice(i.reciter) : findReciter(useSettings.getState().reciter); if (!r) throw new Error(`No reciter found for “${i.reciter}”.`); const w = list(i.surahs); if (w.some((x) => /^(all|everything|whole|quran)/i.test(x))) { const n = missing(r.id).length; void downloadAll(r.id); return { seen: `Started. ${n} surahs are downloading one after another; this takes a while.`, done: { text: `Saving all of ${r.name}, ${n} surahs` } }; }
    const n = w.map(find).filter((x): x is number => x !== null); if (!n.length) throw new Error('Those surahs were not found.'); void (async () => { for (const x of n) await downloadSurah(r.id, x); })(); const said = n.map((x) => SURAHS[x - 1].name).join(', '); return { seen: `Started downloading ${said}.`, done: { text: `Saving ${said} by ${r.name}` } };
  }
  if (name === 'make_playlist') { const r = (i.reciter ? await voice(i.reciter) : null) ?? findReciter(useSettings.getState().reciter); const n = list(i.surahs).map(find).filter((x): x is number => x !== null); if (!n.length) throw new Error('Those surahs were not found.'); const l = useListening.getState(); const id = l.addPlaylist(String(i.name ?? 'Playlist')); for (const x of n) l.addTo(id, { reciter: r.id, surah: x }); return { seen: 'Made.', done: { text: `Made the playlist ${i.name}, ${n.length} ${n.length === 1 ? 'surah' : 'surahs'}` } }; }
  if (name === 'finish_quran_plan') { const d = Math.round(Number(i.days)); if (d > 0) useKhatm.getState().begin(d); else useKhatm.getState().end(); return { seen: d > 0 ? `Started. About ${Math.ceil(604 / d)} pages a day.` : 'Stopped.', done: { text: d > 0 ? `Plan to finish the Quran in ${d} days, about ${Math.ceil(604 / d)} pages a day` : 'Stopped the plan to finish the Quran' } }; }
  if (name === 'remove_plan') { const h = useHifz.getState(); const p = h.plans.find((x) => x.name.toLowerCase().includes(String(i.name).toLowerCase())); if (!p) throw new Error('There is no plan by that name.'); h.removePlan(p.id); return { seen: 'Removed.', done: { text: `Removed ${p.name} from your memorisation` } }; }
  if (name === 'remove_bookmark') { const a = range(String(i.ayah))[0]; const l = useLibrary.getState(); if (a === undefined || !l.bookmarks.some((b) => b.ayah === a)) throw new Error('That ayah is not bookmarked.'); l.toggleBookmark(a); return { seen: 'Removed.', done: { text: `Removed the bookmark on ${keyOf(a)}` } }; }
  throw new Error('That is not something the app can do.');
}
