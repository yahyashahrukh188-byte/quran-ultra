import { router } from 'expo-router';
import { findReciter, loadCatalogue, searchReciters } from '../audio/catalogue';
import { changeReciter, next, pause, play, previous, resume, setGap, setRate, sleepIn, stop, usePlayer } from '../audio/player';
import { indexOfKey, keyOf, matchSurahs, parseReference, refOf, surahOf } from '../data/quran';
import { useHifz } from '../state/hifz';
import { SAVED, useLibrary } from '../state/library';
import { SCENES } from '../design/sceneList';
import { useSettings, type Settings, type ThemeId } from '../state/settings';

/** What a plain spoken request can do in the app. Everything here can be undone by the reader. */
export interface Done { text: string; failed?: boolean; undo?: Partial<Settings> }
type In = Record<string, unknown>;
const THEMES: Record<string, ThemeId> = { midnight: 'midnight', dark: 'midnight', obsidian: 'obsidian', ivory: 'ivory', light: 'ivory', classic: 'classic', paper: 'classic' };
const NAMES: Record<ThemeId, string> = { midnight: 'Midnight, the dark theme', obsidian: 'Obsidian, the softer dark theme', ivory: 'Ivory, the light theme', classic: 'Classic, the paper theme' };
const SCREENS: Record<string, string> = { today: '/', home: '/', quran: '/quran', listen: '/listen', reciters: '/reciters', memorise: '/hifz', study: '/study', search: '/search', bookmarks: '/saved', prayer: '/worship', qibla: '/worship', settings: '/settings', translations: '/translations', downloads: '/downloads', roots: '/roots', recite: '/recite', player: '/player' };

export const ACTION_TOOLS = [
  { name: 'change_settings', description: 'Change how the app looks or behaves. Only when the reader asks for it. Give only what should change.', input_schema: { type: 'object', properties: {
    theme: { type: 'string', enum: ['midnight', 'obsidian', 'ivory', 'classic'], description: 'midnight = dark mode, obsidian = softer dark, ivory = light mode, classic = warm paper' }, reading_view: { type: 'string', enum: ['flow', 'mushaf', 'study'], description: 'flow = Quran text alone, large and calm, mushaf = printed page, study = ayah by ayah with translation' },
    arabic_size: { type: 'integer', minimum: 20, maximum: 48 }, translation_size: { type: 'integer', minimum: 13, maximum: 26 }, show_translation: { type: 'boolean' }, word_by_word: { type: 'boolean' }, tajweed_colours: { type: 'boolean' }, gold_dust: { type: 'string', enum: ['off', 'quiet', 'full'] }, background: { type: 'string', enum: ['auto', 'night', 'desert', 'aurora', 'water', 'marble', 'arches', 'light'], description: 'The picture behind the app. night = mosque under the stars, aurora = emerald sky, auto = a different one on each tab, light = plain soft light' }, nature_sound_volume: { type: 'number', minimum: 0, maximum: 1 }, opening_animation: { type: 'boolean' },
    speed: { type: 'number', minimum: 0.5, maximum: 2 }, repeat_after_reciter: { type: 'number', minimum: 0, maximum: 3, description: 'Pause after each ayah, as a multiple of its length. 0 = off, 1.2 = usual' }, reciter: { type: 'string', description: 'Name of a reciter' }, daily_pages: { type: 'integer', minimum: 1, maximum: 40 }, daily_minutes: { type: 'integer', minimum: 5, maximum: 240 }, name: { type: 'string', description: 'What the app calls the reader' } } } },
  { name: 'open_screen', description: 'Open a screen, or the reader at an ayah, surah, page or juz.', input_schema: { type: 'object', properties: { screen: { type: 'string', enum: Object.keys(SCREENS) }, place: { type: 'string', description: 'Such as 2:255, page 50, juz 30 or Al-Kahf' } } } },
  { name: 'play_recitation', description: 'Play a surah or passage aloud.', input_schema: { type: 'object', properties: { place: { type: 'string', description: 'Where to begin, such as 36:1 or Yasin' }, to: { type: 'string', description: 'Last ayah of a passage, such as 36:12' }, reciter: { type: 'string' }, each_ayah: { type: 'integer', minimum: 1, maximum: 20 }, whole_passage: { type: 'integer', minimum: 0, maximum: 20, description: '0 loops' } }, required: ['place'] } },
  { name: 'control_playback', description: 'Control what is playing.', input_schema: { type: 'object', properties: { action: { type: 'string', enum: ['pause', 'resume', 'next', 'previous', 'stop', 'sleep'] }, minutes: { type: 'integer', minimum: 1, maximum: 240 } }, required: ['action'] } },
  { name: 'save_ayah', description: 'Bookmark an ayah, optionally in a collection, or write a private note on it.', input_schema: { type: 'object', properties: { ayah: { type: 'string', description: 'surah:ayah' }, collection: { type: 'string' }, note: { type: 'string' } }, required: ['ayah'] } },
  { name: 'plan_memorising', description: 'Add a passage to the memorisation plan, divided into portions.', input_schema: { type: 'object', properties: { from: { type: 'string', description: 'surah:ayah, or a surah name for all of it' }, to: { type: 'string', description: 'surah:ayah' }, words_each: { type: 'integer', minimum: 10, maximum: 200 } }, required: ['from'] } },
] as const;
export const isAction = (n: string) => ACTION_TOOLS.some((t) => t.name === n);
const place = (t: unknown): number | null => { const s = String(t ?? '').trim(); if (!s) return null; const r = parseReference(s); if (r) return r.ayah; const m = matchSurahs(s.replace(/\b(surah|surat|sura)\b/gi, ''))[0]; return m ? m.first : null; };
const label = (i: number) => (i === surahOf(i).first ? surahOf(i).name : `${surahOf(i).name} ${keyOf(i)}`);
const parts = (t: string) => (t.normalize('NFKD').replace(/[\u0300-\u036f'’‘ʿʾ]/g, '').toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((x) => !['ibn', 'bin', 'ash', 'abd', 'abdul', 'abdur', 'sheikh', 'shaykh', 'qari', 'imam', 'mufti'].includes(x));
/** One letter added, dropped or changed: Sudays for Sudais, Husari for Husary. */
const nearly = (a: string, b: string) => { if (a === b) return true; if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (a[i] === b[i] && i < a.length) i++; let j = 0; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++; return Math.max(a.length, b.length) - i - j <= 1; };
/** The reciter someone means, however the name is written. A rare name counts for more than a common one. */
async function voice(q: unknown) {
  if (!q) return null; await loadCatalogue().catch(() => {}); const plain = searchReciters(String(q))[0]; if (plain) return plain;
  const want = parts(String(q)); const all = searchReciters('').map((r) => ({ r, has: parts(r.name) })); const worth = (w: string) => { const n = all.filter((x) => x.has.some((h) => nearly(h, w))).length; return n ? 1 / n : 0; }; const weight = new Map(want.map((w) => [w, worth(w)]));
  let best: { r: (typeof all)[number]['r']; n: number } | null = null; for (const x of all) { const n = want.reduce((s, w) => s + (x.has.some((h) => nearly(h, w)) ? weight.get(w)! : 0), 0); if (n > (best?.n ?? 0.04)) best = { r: x.r, n }; } return best?.r ?? null;
}

export async function runAction(name: string, i: In): Promise<Done> {
  const s = useSettings.getState();
  if (name === 'change_settings') {
    const set: Partial<Settings> = {}; const said: string[] = []; const num = (v: unknown, a: number, b: number) => Math.min(b, Math.max(a, Number(v)));
    if (typeof i.theme === 'string' && THEMES[i.theme]) { set.theme = THEMES[i.theme]; said.push(NAMES[set.theme]); }
    if (i.reading_view === 'mushaf' || i.reading_view === 'study' || i.reading_view === 'flow') { set.readerMode = i.reading_view; said.push({ mushaf: 'mushaf pages', study: 'Quran with translation', flow: 'Quran only' }[i.reading_view]); }
    if (i.arabic_size !== undefined) { set.arabicSize = num(i.arabic_size, 20, 48); said.push(`Arabic size ${set.arabicSize}`); } if (i.translation_size !== undefined) { set.translationSize = num(i.translation_size, 13, 26); said.push(`translation size ${set.translationSize}`); }
    const flag = (k: string, key: 'showTranslation' | 'wordByWord' | 'tajweed' | 'splash', t: string) => { if (typeof i[k] === 'boolean') { set[key] = i[k] as boolean; said.push(`${t} ${i[k] ? 'on' : 'off'}`); } }; flag('show_translation', 'showTranslation', 'translation'); flag('word_by_word', 'wordByWord', 'word by word'); flag('tajweed_colours', 'tajweed', 'tajweed colours'); flag('opening_animation', 'splash', 'gold opening');
    if (i.word_by_word === true) set.readerMode = 'study';
    if (i.gold_dust === 'off' || i.gold_dust === 'quiet' || i.gold_dust === 'full') { set.dust = i.gold_dust; said.push(`gold dust ${i.gold_dust}`); }
    const bg = SCENES.find((x) => x.id === i.background); if (bg) { set.scene = bg.id; said.push(`the ${bg.name.toLowerCase()} background`); } if (i.nature_sound_volume !== undefined) { set.soundLevel = num(i.nature_sound_volume, 0, 1); said.push('nature sound volume'); }
    if (i.daily_pages !== undefined) { set.dailyPages = num(i.daily_pages, 1, 40); said.push(`${set.dailyPages} pages a day`); } if (i.daily_minutes !== undefined) { set.dailyMinutes = num(i.daily_minutes, 5, 240); said.push(`${set.dailyMinutes} minutes of listening a day`); }
    if (typeof i.name === 'string') { set.name = i.name.trim().slice(0, 30); }
    const undo = Object.fromEntries(Object.keys(set).map((k) => [k, s[k as keyof Settings]])) as Partial<Settings>; if (Object.keys(set).length) s.set(set);
    if (i.speed !== undefined) { undo.rate = s.rate; setRate(num(i.speed, 0.5, 2)); said.push(`${num(i.speed, 0.5, 2)}× speed`); } if (i.repeat_after_reciter !== undefined) { undo.gap = s.gap; const g = num(i.repeat_after_reciter, 0, 3); setGap(g); said.push(g ? 'a pause after each ayah to repeat it' : 'no pause between ayahs'); }
    if (i.reciter) { const r = await voice(i.reciter); if (!r) throw new Error(`No reciter found for “${i.reciter}”.`); undo.reciter = s.reciter; changeReciter(r.id); said.push(r.name); }
    const greet = set.name === undefined ? '' : set.name ? `You will be greeted as ${set.name}` : 'Your name was removed'; if (!said.length && !greet) throw new Error('Nothing to change was given.'); return { text: [said.length ? `Changed to ${said.join(', ')}` : '', greet].filter(Boolean).join('. '), undo };
  }
  if (name === 'open_screen') { if (i.place) { const a = place(i.place); if (a === null) throw new Error(`“${i.place}” was not found.`); router.push(`/read?ayah=${a}`); return { text: `Opened ${label(a)}` }; } const to = SCREENS[String(i.screen)]; if (!to) throw new Error('No such screen.'); router.push(to as Parameters<typeof router.push>[0]); return { text: `Opened ${i.screen}` }; }
  if (name === 'play_recitation') {
    const a = place(i.place); if (a === null) throw new Error(`“${i.place}” was not found.`); const r = i.reciter ? await voice(i.reciter) : null; if (i.reciter && !r) throw new Error(`No reciter found for “${i.reciter}”.`); const b = i.to ? place(i.to) : null; const ranged = b !== null && b >= a && surahOf(b).n === surahOf(a).n;
    const repeat = i.each_ayah !== undefined || i.whole_passage !== undefined; const end = surahOf(a).first + surahOf(a).count - 1;
    await play(a, { reciter: r?.id, ...(ranged || repeat ? { from: a, to: ranged ? b! : refOf(a).ayah === 1 ? end : a, each: Number(i.each_ayah ?? 1), whole: Number(i.whole_passage ?? 1) } : {}) }); const err = usePlayer.getState().error; if (err) throw new Error(err); return { text: `Playing ${label(a)}, ${findReciter(usePlayer.getState().reciter).name}` };
  }
  if (name === 'control_playback') { const a = String(i.action); if (a !== 'resume' && usePlayer.getState().surah === null) throw new Error('Nothing is playing.'); if (a === 'pause') pause(); else if (a === 'resume') resume(); else if (a === 'next') next(); else if (a === 'previous') previous(); else if (a === 'stop') stop(); else if (a === 'sleep') { const m = Number(i.minutes ?? 20); sleepIn(m); return { text: `Playback will stop in ${m} minutes` }; } return { text: { pause: 'Paused', resume: 'Playing', next: 'Next ayah', previous: 'Previous ayah', stop: 'Stopped' }[a] ?? 'Done' }; }
  if (name === 'save_ayah') {
    const a = indexOfKey(String(i.ayah)); if (a === null) throw new Error('That ayah does not exist.'); const l = useLibrary.getState(); const col = String(i.collection ?? '').trim(); if (col) l.addCollection(col);
    if (typeof i.note === 'string' && i.note.trim()) { const old = l.notes[a]?.text; l.setNote(a, old ? `${old}\n\n${i.note}` : i.note); if (!col) return { text: `Note saved on ${label(a)}` }; }
    if (!l.bookmarks.some((b) => b.ayah === a)) l.toggleBookmark(a, col || SAVED); else if (col) l.moveBookmark(a, col); return { text: `Bookmarked ${surahOf(a).name} ${keyOf(a)}${col ? ` in ${col}` : ''}` };
  }
  if (name === 'plan_memorising') { const a = place(i.from); if (a === null) throw new Error(`“${i.from}” was not found.`); const e = i.to ? place(i.to) : null; const su = surahOf(a); const b = e !== null && e >= a ? e : su.first + su.count - 1; const title = a === su.first && b === su.first + su.count - 1 ? su.name : `${su.name} from ${keyOf(a)}`; useHifz.getState().addPlan(title, a, b, Math.min(200, Math.max(10, Number(i.words_each ?? 40)))); return { text: `Added ${title} to your memorisation` }; }
  throw new Error('That is not something the app can do.');
}

/** Everyday requests the app understands by itself, without AI and without a connection. Null means it is a question. */
export function understand(raw: string): { name: string; input: In } | null {
  const t = raw.trim().replace(/[.!?؟]+$/, '').replace(/^(please|can you|could you|hey|ok|okay|pls|plz|i want you to|i want to|يا|من فضلك)\s+/gi, '').replace(/^(please|can you|could you)\s+/i, ''); const l = t.toLowerCase(); const S = (input: In) => ({ name: 'change_settings', input });
  if (l.length > 90 || /^(what|why|who|how|when|where|which|explain|tell|is|are|does|do|did|ما|من|لماذا|كيف|هل)\b/.test(l)) return null; let m: RegExpMatchArray | null; const s = useSettings.getState();
  const verb = /\b(make|turn|switch|change|set|put|use|go|enable|mode|theme|want)\b/.test(l);
  if (/\b(background|wallpaper|backdrop)\b/.test(l)) { const w = SCENES.find((x) => l.includes(x.id) || l.includes(x.name.toLowerCase())) ?? SCENES.find((x) => (x.id === 'night' && /mosque|star|moon/.test(l)) || (x.id === 'aurora' && /green|emerald|sky/.test(l)) || (x.id === 'desert' && /sand|dune/.test(l)) || (x.id === 'water' && /sea|ocean|wave/.test(l)) || (x.id === 'light' && /plain|none|off|remove/.test(l))); if (w) return S({ background: w.id }); const at = SCENES.findIndex((x) => x.id === s.scene); return S({ background: SCENES[(at + 1) % SCENES.length].id }); }
  if (/الوضع (الفاتح|النهاري)/.test(t) || (/\b(light|white|bright|ivory|day)( ?mode| theme)?\b/.test(l) && (verb || l.split(' ').length <= 2))) return S({ theme: 'ivory' });
  if (/الوضع (الداكن|المظلم|الليلي)/.test(t) || (/\b(dark|black|night|midnight)( ?mode| theme)?\b/.test(l) && (verb || l.split(' ').length <= 2))) return S({ theme: 'midnight' });
  if (/\bobsidian|gr[ae]y\b/.test(l) && verb) return S({ theme: 'obsidian' }); if (/\b(paper|classic|sepia|cream)\b/.test(l) && (verb || l.split(' ').length <= 2)) return S({ theme: 'classic' });
  if ((m = t.match(/^(?:call me|my name is|i am|i'm|اسمي)\s+([\p{L}' -]{2,30})$/iu))) return S({ name: m[1].trim() });
  if (/\b(bigger|larger|increase|zoom in)\b/.test(l) && /\b(text|font|arabic|size|letters|words|writing)\b/.test(l)) return S({ arabic_size: s.arabicSize + 6, translation_size: s.translationSize + 2, ...(s.readerMode === 'mushaf' ? { reading_view: 'flow' } : {}) }); if (/\b(smaller|decrease|reduce)\b/.test(l) && /\b(text|font|arabic|size|letters|words|writing)\b/.test(l)) return S({ arabic_size: s.arabicSize - 6, translation_size: s.translationSize - 2 });
  const off = /\b(off|hide|disable|remove|without|no|stop)\b/.test(l); const on = /\b(on|show|enable|add|with|turn)\b/.test(l);
  if (/\btajwee?d\b/.test(l) && (on || off)) return S({ tajweed_colours: !off }); if (/\bword[ -]by[ -]word\b/.test(l)) return S({ word_by_word: !off }); if (/\btranslations?\b/.test(l) && (on || off) && l.split(' ').length <= 6) return S({ show_translation: !off, ...(off ? {} : { reading_view: 'study' }) }); if (/\b(dust|particles|sparkles?)\b/.test(l)) return S({ gold_dust: off ? 'off' : 'full' });
  if (/\b(repeat after|pause (after|between)|time to repeat|gap)\b/.test(l)) return S({ repeat_after_reciter: off ? 0 : 1.2 }); if ((m = l.match(/(?:speed|play (?:at|it at))\s*(?:to|at)?\s*(\d(?:\.\d+)?)/)) || (m = l.match(/^(\d(?:\.\d+)?)\s?x$/))) return S({ speed: Number(m[1]) }); if (/\b(slower|slow down)\b/.test(l)) return S({ speed: Math.max(0.5, +(s.rate - 0.25).toFixed(2)) }); if (/\b(faster|speed up)\b/.test(l)) return S({ speed: Math.min(2, +(s.rate + 0.25).toFixed(2)) });
  if ((m = l.match(/\b(?:sleep|stop) (?:timer )?(?:in|after)\s+(\d+)/))) return { name: 'control_playback', input: { action: 'sleep', minutes: Number(m[1]) } }; if (/^(pause|resume|next|previous|stop|continue)( (it|the audio|playing|recitation|ayah|verse|surah))?$/.test(l)) return { name: 'control_playback', input: { action: l.startsWith('continue') ? 'resume' : l.split(' ')[0] } };
  if ((m = t.match(/^(?:bookmark|save)\s+(.+)$/i))) { const a = place(m[1].replace(/\b(ayah|verse)\b/gi, '')); if (a !== null) return { name: 'save_ayah', input: { ayah: keyOf(a) } }; }
  if ((m = t.match(/^(?:memori[sz]e|help me memori[sz]e|احفظ)\s+(.+)$/i)) && place(m[1]) !== null) return { name: 'plan_memorising', input: { from: m[1] } };
  if ((m = t.match(/^(?:play|recite|listen to|شغل|اقرأ)\s+(.+?)(?:\s+(?:by|with|from|بصوت)\s+(.+))?$/i))) { if (place(m[1]) !== null) return { name: 'play_recitation', input: { place: m[1], ...(m[2] ? { reciter: m[2] } : {}) } }; }
  if ((m = t.match(/^(?:open|go to|take me to|show me|show|read|افتح)\s+(?:the |my )?(.+?)(?: screen| page| tab)?$/i))) { const w = m[1].toLowerCase(); const key = Object.keys(SCREENS).find((k) => w === k || w === `${k}s`) ?? ({ hifz: 'memorise', memorize: 'memorise', 'prayer times': 'prayer', prayers: 'prayer', notes: 'bookmarks', saved: 'bookmarks', 'home screen': 'home' } as Record<string, string>)[w]; if (key) return { name: 'open_screen', input: { screen: key } }; if (/^(page|juz|hizb)?\s*\d/.test(t.replace(/^\S+\s+(to\s+)?/i, '')) ? place(t.replace(/^(open|go to|take me to|show me|show|read|افتح)\s+/i, '')) !== null : place(m[1]) !== null) return { name: 'open_screen', input: { place: /^\d+$/.test(m[1]) || /page$/i.test(t) ? m[1] : t.replace(/^(open|go to|take me to|show me|show|read|افتح)\s+(the |my )?/i, '') } }; }
  if ((m = t.match(/^(?:use|change (?:the )?reciter to|switch to|i want)\s+(.+)$/i)) && searchReciters(m[1]).length && !place(m[1])) return S({ reciter: m[1] });
  return null;
}
