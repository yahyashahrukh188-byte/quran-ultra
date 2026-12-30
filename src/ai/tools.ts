import { AYAHS, SURAHS, indexOf, indexOfKey, keyOf, surahOf } from '../data/quran';
import { TAFSIRS, chapterWords, tafsir } from '../data/quranCom';
import { allRoots, rootEntry, rootOf, unique } from '../data/roots';
import { searchMeaning, searchText } from '../data/search';
import { ACTION_TOOLS } from './actions';
import { CATALOG, loadTranslation, translationById } from '../data/translations';

export interface Source { kind: 'tafsir' | 'translation' | 'lexicon' | 'search'; title: string; detail: string; ayah?: number; tafsir?: number }
const tr = async (id: string, i: number) => (await loadTranslation(id))?.[i] ?? '';
const brief = async (i: number) => `${keyOf(i)} (${surahOf(i).name}): ${await tr('hilali', i)}`;

const LOOKUPS = [
  { name: 'search_quran', description: 'Find ayahs. mode "meaning" ranks by closeness of meaning and suits topics and questions; mode "words" finds exact words in Arabic or in the English translations.', input_schema: { type: 'object', properties: { query: { type: 'string' }, mode: { type: 'string', enum: ['meaning', 'words'] }, limit: { type: 'integer', minimum: 1, maximum: 30 } }, required: ['query', 'mode'] } },
  { name: 'get_ayahs', description: 'Read up to 40 consecutive ayahs with Arabic and translation. Call this before explaining any ayah.', input_schema: { type: 'object', properties: { surah: { type: 'integer' }, from: { type: 'integer' }, to: { type: 'integer' }, translations: { type: 'array', items: { type: 'string', enum: ['hilali', 'sahih', 'pickthall', 'yusufali'] } } }, required: ['surah', 'from', 'to'] } },
  { name: 'get_tafsir', description: `Read published commentary on one ayah. Sources: ${TAFSIRS.map((t) => `${t.id} = ${t.name}, ${t.author}`).join('; ')}. Use it for any claim about what an ayah means, why it was revealed, or what scholars said.`, input_schema: { type: 'object', properties: { ayah: { type: 'string', description: 'surah:ayah, such as 2:255' }, source: { type: 'integer', enum: TAFSIRS.map((t) => t.id) } }, required: ['ayah', 'source'] } },
  { name: 'get_words', description: 'Word-by-word English, transliteration and root for one ayah.', input_schema: { type: 'object', properties: { ayah: { type: 'string' } }, required: ['ayah'] } },
  { name: 'get_root', description: 'Every form and occurrence of an Arabic root, given as Arabic letters without spaces, such as رحم.', input_schema: { type: 'object', properties: { root: { type: 'string' } }, required: ['root'] } },
] as const;
export const TOOLS = [...LOOKUPS, ...ACTION_TOOLS];

type Input = Record<string, unknown>;
export async function runTool(name: string, input: Input, note: (s: Source) => void): Promise<string> {
  if (name === 'search_quran') {
    const q = String(input.query ?? ''); const n = Math.min(30, Number(input.limit ?? 12)); const hits = input.mode === 'words' ? searchText(q, ['hilali', 'sahih'], n) : searchMeaning(q, n);
    note({ kind: 'search', title: input.mode === 'words' ? 'Word search' : 'Meaning search', detail: `“${q}”, ${hits.length} ayahs` });
    return hits.length ? (await Promise.all(hits.map((h) => brief(h.ayah)))).join('\n') : 'No ayahs matched.';
  }
  if (name === 'get_ayahs') {
    const s = SURAHS[Number(input.surah) - 1]; const a = s && indexOf(s.n, Number(input.from)); if (!s || a === null) return 'That reference does not exist.';
    const b = Math.min(a + 39, indexOf(s.n, Number(input.to)) ?? s.first + s.count - 1); const ids = (Array.isArray(input.translations) && input.translations.length ? input.translations : ['hilali']) as string[];
    for (const id of ids) { const m = translationById(id); if (m) note({ kind: 'translation', title: m.title, detail: m.author }); }
    const out: string[] = []; for (let i = a; i <= Math.max(a, b); i++) out.push(`${keyOf(i)}\n${AYAHS[i]}\n${(await Promise.all(ids.map(async (id) => `[${CATALOG.find((c) => c.id === id)?.title}] ${await tr(id, i)}`))).join('\n')}`); return out.join('\n\n');
  }
  if (name === 'get_tafsir') {
    const key = String(input.ayah); const i = indexOfKey(key); const src = TAFSIRS.find((t) => t.id === Number(input.source)) ?? TAFSIRS[0]; if (i === null) return 'That reference does not exist.';
    const p = await tafsir(src.id, key); const text = p.blocks.map((b) => (b.kind === 'h' ? `# ${b.text}` : b.text)).join('\n'); if (!text) return `${src.name} has no separate entry for ${key}.`;
    note({ kind: 'tafsir', title: src.name, detail: `On ${key}`, ayah: i, tafsir: src.id }); return `${src.name}, ${src.author}, covering ${p.covers[0]}${p.covers.length > 1 ? ` to ${p.covers[p.covers.length - 1]}` : ''}:\n${text.slice(0, 14000)}${text.length > 14000 ? '\n[The passage continues; say that you read only its first part.]' : ''}`;
  }
  if (name === 'get_words') {
    const i = indexOfKey(String(input.ayah)); if (i === null) return 'That reference does not exist.'; const s = surahOf(i); const g = (await chapterWords(s.n))[i - s.first]; note({ kind: 'lexicon', title: 'Word by word', detail: `Quran.com and the Quranic Arabic Corpus, ${keyOf(i)}` });
    return AYAHS[i].split(' ').map((w, n) => `${n + 1}. ${w}${g ? ` | ${g[n].tr} | ${g[n].t}` : ''} | root ${rootOf(i, n) ?? 'none'}`).join('\n');
  }
  if (name === 'get_root') {
    const e = rootEntry(String(input.root).replace(/\s/g, '')); if (!e) return `Not found. Roots in the corpus with the same first letter: ${allRoots().filter((r) => r[0] === String(input.root)[0]).slice(0, 60).join(' ')}`;
    note({ kind: 'lexicon', title: 'Quranic Arabic Corpus', detail: `Root ${e.root}, ${e.count} occurrences` }); return `Root ${e.root}: ${e.count} occurrences.\n${e.forms.map((f) => `${f.lemma} (${f.hits.length}): ${unique(f.hits).slice(0, 25).map(keyOf).join(', ')}`).join('\n')}`;
  }
  return 'Unknown tool.';
}
