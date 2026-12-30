import { getJSON, setJSON } from './files';
import { SURAHS, indexOfKey, wordCount } from './quran';

/** Set only for the shareable web preview, which is not allowed to reach other sites. */
export const PREVIEW = process.env.EXPO_PUBLIC_PREVIEW === '1';
export const PREVIEW_NOTE = 'This preview page cannot reach other sites. Recitations, tafsir and word meanings load in the installed app.';
const API = 'https://api.quran.com/api/v4';
async function get<T>(path: string): Promise<T> {
  if (PREVIEW) throw new Error(PREVIEW_NOTE);
  let res: Response;
  try { res = await fetch(API + path); } catch { throw new Error('No connection. This needs the internet the first time; after that it stays on your device.'); }
  if (!res.ok) throw new Error(`Quran.com answered ${res.status}. Try again in a moment.`);
  return res.json() as Promise<T>;
}
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = await getJSON<T>(key); if (hit) return hit;
  const v = await load(); setJSON(key, v).catch(() => {}); return v;
}

/** [firstWord, endWord, startMs, endMs] with 0-based words and an exclusive end. */
export type Segment = [number, number, number, number];
export interface AyahAudio { url: string; segments: Segment[] }

export const absolute = (u: string) => (u.startsWith('//') ? `https:${u}` : /^https?:/.test(u) ? u : `https://verses.quran.com/${u}`);
/** Keeps published timings only. Anything malformed is dropped, never guessed. */
export function cleanSegments(raw: unknown, words: number): Segment[] {
  if (!Array.isArray(raw)) return [];
  const out: Segment[] = [];
  for (const s of raw as number[][]) {
    if (!Array.isArray(s) || s.some((n) => typeof n !== 'number')) continue;
    const seg: Segment | null = s.length === 4 ? [s[0], s[1], s[2], s[3]] : s.length === 3 ? [s[0] - 1, s[0], s[1], s[2]] : null;
    if (seg && seg[0] >= 0 && seg[1] <= words && seg[1] > seg[0] && seg[3] > seg[2]) out.push(seg);
  }
  return out;
}
export const chapterAudio = (reciter: number, surah: number) => cached(`audio-${reciter}-${surah}`, async () => {
  const r = await get<{ audio_files: { verse_key: string; url: string; segments?: unknown }[] }>(`/recitations/${reciter}/by_chapter/${surah}?fields=segments&per_page=300`);
  const s = SURAHS[surah - 1]; const out: AyahAudio[] = [];
  for (const f of r.audio_files) { const i = indexOfKey(f.verse_key); if (i !== null) out[i - s.first] = { url: absolute(f.url), segments: cleanSegments(f.segments, wordCount(i)) }; }
  if (out.length !== s.count || out.includes(undefined as never)) throw new Error('This recitation is missing some ayahs, so it was not loaded.');
  return out;
});

export interface Gloss { t: string; tr: string; audio: string | null }
/** Word-by-word English. An ayah whose words do not line up one to one with the mushaf text is returned as null. */
export const chapterWords = (surah: number) => cached(`words-${surah}`, async () => {
  const s = SURAHS[surah - 1]; const out: (Gloss[] | null)[] = new Array(s.count).fill(null);
  type R = { verses: { verse_key: string; words: { char_type_name: string; audio_url: string | null; translation?: { text: string | null }; transliteration?: { text: string | null } }[] }[]; pagination: { next_page: number | null } };
  let page: number | null = 1;
  while (page) {
    const r: R = await get<R>(`/verses/by_chapter/${surah}?words=true&language=en&per_page=50&page=${page}`);
    for (const v of r.verses) {
      const i = indexOfKey(v.verse_key); if (i === null) continue;
      const w = v.words.filter((x) => x.char_type_name === 'word').map((x) => ({ t: (x.translation?.text ?? '').trim(), tr: (x.transliteration?.text ?? '').trim(), audio: x.audio_url ? `https://audio.qurancdn.com/${x.audio_url}` : null }));
      if (w.length === wordCount(i)) out[i - s.first] = w;
    }
    page = r.pagination.next_page;
  }
  return out;
});

export interface TafsirSource { id: number; name: string; author: string; language: 'English' | 'Arabic' }
export const TAFSIRS: TafsirSource[] = [
  { id: 169, name: 'Tafsir Ibn Kathir (abridged)', author: 'Ismāʿīl ibn Kathīr, d. 774 AH', language: 'English' },
  { id: 168, name: "Maʿārif al-Qurʾān", author: 'Mufti Muhammad Shafi, d. 1396 AH', language: 'English' },
  { id: 16, name: 'التفسير الميسر', author: 'King Fahd Complex', language: 'Arabic' },
  { id: 91, name: 'تفسير السعدي', author: 'ʿAbd al-Raḥmān al-Saʿdī, d. 1376 AH', language: 'Arabic' },
];
export interface Passage { source: string; covers: string[]; blocks: { kind: 'h' | 'p'; text: string }[] }
const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', mdash: '—', ndash: '–', hellip: '…' };
export function htmlBlocks(html: string): Passage['blocks'] {
  const out: Passage['blocks'] = [];
  for (const m of html.replace(/<br\s*\/?>/gi, '\n').matchAll(/<(h[1-6]|p|div|li)[^>]*>([\s\S]*?)<\/\1>|([^<]+)/gi)) {
    const text = (m[2] ?? m[3] ?? '').replace(/<[^>]+>/g, '').replace(/&([a-z#0-9]+);/gi, (x, e: string) => entities[e] ?? x).replace(/[ \t]+/g, ' ').trim();
    if (text) out.push({ kind: m[1]?.toLowerCase().startsWith('h') ? 'h' : 'p', text });
  }
  return out;
}
export const tafsir = (source: number, key: string) => cached(`tafsir-${source}-${key.replace(':', '-')}`, async (): Promise<Passage> => {
  const r = await get<{ tafsir: { verses?: Record<string, unknown>; resource_name: string; text: string } }>(`/tafsirs/${source}/by_ayah/${key}`);
  return { source: r.tafsir.resource_name, covers: Object.keys(r.tafsir.verses ?? { [key]: 1 }), blocks: htmlBlocks(r.tafsir.text ?? '') };
});
