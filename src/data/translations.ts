import { getJSON, setJSON, remove } from './files';
import { PREVIEW, PREVIEW_NOTE } from './quranCom';
import { SURAHS, AYAH_COUNT } from './quran';

export interface Translation { id: string; title: string; author: string; language: string; source: string; bundled: boolean; rtl?: boolean; version?: string; encKey?: string }
type Notes = Record<number, string>;

const bundled: Record<string, () => string[]> = {
  hilali: () => require('../../assets/data/tr-hilali.json'),
  sahih: () => require('../../assets/data/tr-sahih.json'),
  pickthall: () => require('../../assets/data/tr-pickthall.json'),
  yusufali: () => require('../../assets/data/tr-yusufali.json'),
  translit: () => require('../../assets/data/tr-translit.json'),
};
const TANZIL = 'Tanzil.net';
const ENC = 'QuranEnc.com';
export const CATALOG: Translation[] = [
  { id: 'hilali', title: 'The Noble Quran', author: 'Dr. Muhammad Taqi-ud-Din al-Hilali and Dr. Muhammad Muhsin Khan', language: 'English', source: TANZIL, bundled: true },
  { id: 'sahih', title: 'Saheeh International', author: 'Umm Muhammad and team', language: 'English', source: TANZIL, bundled: true },
  { id: 'pickthall', title: 'The Meaning of the Glorious Quran', author: 'Mohammed Marmaduke Pickthall', language: 'English', source: TANZIL, bundled: true },
  { id: 'yusufali', title: 'The Holy Quran', author: 'Abdullah Yusuf Ali', language: 'English', source: TANZIL, bundled: true },
  { id: 'translit', title: 'Transliteration', author: 'Tanzil', language: 'Latin letters', source: TANZIL, bundled: true },
  { id: 'enc-hilali', encKey: 'english_hilali_khan', title: 'The Noble Quran, with footnotes', author: 'al-Hilali and Muhsin Khan, current QuranEnc edition', language: 'English', source: ENC, bundled: false },
  { id: 'enc-urdu', encKey: 'urdu_junagarhi', title: 'Urdu', author: 'Muhammad Ibrahim Junagarhi', language: 'اردو', source: ENC, bundled: false, rtl: true },
  { id: 'enc-french', encKey: 'french_hameedullah', title: 'French', author: 'Muhammad Hamidullah', language: 'Français', source: ENC, bundled: false },
  { id: 'enc-turkish', encKey: 'turkish_rwwad', title: 'Turkish', author: 'Rowwad Translation Center', language: 'Türkçe', source: ENC, bundled: false },
  { id: 'enc-indonesian', encKey: 'indonesian_affairs', title: 'Indonesian', author: 'Ministry of Religious Affairs', language: 'Bahasa Indonesia', source: ENC, bundled: false },
  { id: 'enc-bengali', encKey: 'bengali_zakaria', title: 'Bengali', author: 'Dr. Abu Bakr Muhammad Zakaria', language: 'বাংলা', source: ENC, bundled: false },
  { id: 'enc-spanish', encKey: 'spanish_garcia', title: 'Spanish', author: 'Isa García', language: 'Español', source: ENC, bundled: false },
  { id: 'enc-german', encKey: 'german_bubenheim', title: 'German', author: 'Frank Bubenheim and Nadeem Elyas', language: 'Deutsch', source: ENC, bundled: false },
];
export const translationById = (id: string) => CATALOG.find((t) => t.id === id);

const memory = new Map<string, { text: string[]; notes: Notes }>();
/** Text for all 6,236 ayahs, or null when this translation has not been downloaded. */
export async function loadTranslation(id: string): Promise<string[] | null> {
  const hit = memory.get(id); if (hit) return hit.text;
  if (bundled[id]) { const text = bundled[id](); memory.set(id, { text, notes: {} }); return text; }
  const saved = await getJSON<{ text: string[]; notes: Notes }>(`translation-${id}`);
  if (!saved || saved.text.length !== AYAH_COUNT) return null;
  memory.set(id, saved); return saved.text;
}
export const translationSync = (id: string): string[] | null => {
  if (!memory.has(id) && bundled[id]) memory.set(id, { text: bundled[id](), notes: {} });
  return memory.get(id)?.text ?? null;
};
export const footnote = (id: string, ayah: number): string | undefined => memory.get(id)?.notes[ayah];

/** Downloads every surah from QuranEnc and only keeps the result when all 6,236 ayahs arrived in order. */
export async function downloadTranslation(id: string, onProgress: (f: number) => void): Promise<void> {
  const t = translationById(id); if (!t?.encKey) throw new Error('This translation cannot be downloaded.'); if (PREVIEW) throw new Error(PREVIEW_NOTE);
  const text: string[] = new Array(AYAH_COUNT); const notes: Notes = {}; let done = 0; let next = 0;
  const worker = async () => {
    while (next < SURAHS.length) {
      const s = SURAHS[next++];
      const res = await fetch(`https://quranenc.com/api/v1/translation/sura/${t.encKey}/${s.n}`);
      if (!res.ok) throw new Error(`QuranEnc answered ${res.status}. Try again in a moment.`);
      const rows = ((await res.json()) as { result: { aya: string; translation: string; footnotes?: string }[] }).result;
      if (rows.length !== s.count) throw new Error(`Surah ${s.n} arrived incomplete. Nothing was saved.`);
      for (const r of rows) { const i = s.first + Number(r.aya) - 1; text[i] = r.translation; if (r.footnotes) notes[i] = r.footnotes; }
      onProgress(++done / SURAHS.length);
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  for (let i = 0; i < AYAH_COUNT; i++) if (!text[i]) throw new Error('The download was incomplete. Nothing was saved.');
  await setJSON(`translation-${id}`, { text, notes }); memory.set(id, { text, notes });
}
export async function removeTranslation(id: string) { memory.delete(id); await remove(`translation-${id}`); }
