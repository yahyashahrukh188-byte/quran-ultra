import { fetch as streamFetch } from 'expo/fetch';
import { ACCOUNT_KEY, ACCOUNT_URL } from '../account/config';
import { token } from '../account/session';
import { ACTION_TOOLS } from './actions';
import { SURAHS, indexOf, indexOfKey, keyOf, matchSurahs, parseReference, surahOf } from '../data/quran';
import { PREVIEW, TAFSIRS, tafsir } from '../data/quranCom';
import { searchMeaning, searchText } from '../data/search';
import { loadTranslation, translationById } from '../data/translations';

/** Study answers come from open models, reached through the app's own server. Which model answers can change there at any time. */
export interface Source { kind: 'tafsir' | 'translation' | 'lexicon' | 'search'; title: string; detail: string; ayah?: number; tafsir?: number }
export interface Call { name: string; input: Record<string, unknown> }
export interface Turn { role: 'user' | 'assistant'; content: string }
export class AiError extends Error { constructor(message: string, readonly kind: 'off' | 'limit' | 'network' | 'other') { super(message); } }
const URL_ASK = `${ACCOUNT_URL}/functions/v1/ask`; const head = async () => { const t = await token(); return { 'content-type': 'application/json', apikey: ACCOUNT_KEY, ...(t ? { authorization: `Bearer ${t}` } : {}) }; };
let status: Promise<boolean> | null = null;
export const companionOn = (): Promise<boolean> => (status ??= PREVIEW ? Promise.resolve(false) : fetch(URL_ASK, { headers: { apikey: ACCOUNT_KEY } }).then((r) => r.json() as Promise<{ on: boolean }>).then((x) => x.on).catch(() => { status = null; return false; }));

const NAMED: [RegExp, string][] = [[/ay(at|ah)\s*(al|ul)?[\s-]*kurs/i, '2:255'], [/throne verse/i, '2:255'], [/verse of light|ay(at|ah)\s*(an|al)?[\s-]*nur\b/i, '24:35'], [/آية الكرسي|اية الكرسي/, '2:255'], [/آية النور/, '24:35']];
/** Where well-known stories and feelings are spoken of. A simple search misses these, so the right passages are laid out first. */
const KNOWN: [RegExp, string][] = [
  [/\b(musa|moses|moosa|pharaoh|firaun|fir'?awn)\b|موسى|فرعون/i, '28:7 28:30-32 20:25-28 26:61-66 20:77 10:90-92 28:40'], [/\b(yusuf|yousuf|yusof|joseph)\b|يوسف/i, '12:4-5 12:15 12:20-21 12:23 12:33 12:54-55 12:90-92 12:100'],
  [/\b(ibrahim|ibraheem|abraham)\b|[إا]براهيم/i, '6:76-79 21:68-69 37:102-107 2:127-128 14:35'], [/\b(nuh|nooh|noah)\b|نوح/i, '71:5-6 11:37-38 11:40-44 23:28'], [/\b(yunus|younus|jonah|whale)\b|يونس/i, '21:87-88 37:139-146 68:48-50'],
  [/\b(maryam|mary)\b|مريم/i, '3:42-43 19:16-26 66:12'], [/\b(isa|eesa|jesus)\b|عيسى/i, '3:45-46 19:29-34 3:49 4:157-158'], [/\b(adam|eve|hawwa|iblis)\b|آدم/i, '2:30-31 2:34-37 7:20-23 15:28-31'],
  [/\b(ayyub|ayub|prophet job)\b|أيوب/i, '21:83-84 38:41-44'], [/\b(sulayman|sulaiman|suleiman|solomon|bilqis|sheba)\b|سليمان/i, '27:16-19 27:22-24 27:38-44 38:35'], [/\b(dawud|dawood|david|goliath|jalut)\b|داود/i, '2:249-251 21:79-80 38:17-20'],
  [/\b(cave|kahf sleepers|sleepers)\b|أصحاب الكهف/i, '18:10-18 18:25'], [/\bkhi?dh?r\b|الخضر/i, '18:65-70 18:71 18:74 18:77-82'], [/\b(dhul|zul)[ -]?qarnay?n\b|ذو القرنين/i, '18:83-86 18:93-98'],
  [/\b(anxi\w*|stress\w*|worr\w+|overwhelm\w*|panic\w*|nervous|scared|afraid)\b|قلق|خائف/i, '13:28 94:5-6 2:286 65:2-3 9:40 3:173 20:46'], [/\b(sad\w*|depress\w*|grie\w+|heartbr\w+|lonely|alone|cry\w*|lost)\b|حزن/i, '93:3-5 94:5-6 3:139 12:86 2:155-157 50:16'],
  [/\b(forgiv\w*|repent\w*|tawbah?|sin|sins|sinned|guilt\w*|ashamed)\b|توبة|ذنب/i, '39:53 4:110 25:70 3:135 66:8 11:114'], [/\b(parents?|mother|mum|mom|father|dad)\b|الوالدين/i, '17:23-24 31:14-15 46:15 29:8'], [/\b(patien\w*|sabr)\b|صبر/i, '2:153 2:155-157 3:200 39:10 103:1-3'],
  [/\b(marriage|marry|spouse|wife|husband)\b|زواج/i, '30:21 4:19 25:74 2:187'], [/\b(grat\w+|thankful\w*|shukr)\b|شكر/i, '14:7 31:12 2:152 27:40 55:13'], [/\b(anger|angry|temper)\b|غضب/i, '3:133-134 42:37 7:199-200 41:34'], [/\b(rizq|provision|poverty|poor|job|broke)\b|رزق/i, '65:2-3 11:6 2:261 51:22 29:60']];
export const known = (q: string): number[] => [...new Set(KNOWN.filter(([r]) => r.test(q)).slice(0, 2).flatMap(([, k]) => k.split(' ').flatMap((x) => pointed(x))))];
/** The ayahs a question plainly points at: 2:255, "Yusuf 87", "last two of Baqarah", or a surah by name. */
export function pointed(q: string): number[] {
  for (const [r, k] of NAMED) if (r.test(q)) return [indexOfKey(k)!];
  const refs = [...q.matchAll(/\b(\d{1,3})\s*:\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\b/g)].flatMap((m) => { const a = indexOf(+m[1], +m[2]); const b = m[3] ? indexOf(+m[1], +m[3]) : a; return a === null ? [] : Array.from({ length: Math.min(8, Math.max(0, (b ?? a) - a) + 1) }, (_, i) => a + i); }); if (refs.length) return refs.slice(0, 10);
  const m = q.match(/\b(?:surah|surat|sura|soorah)\s+([a-z'’ʿ-]+(?:\s(?!about|teach|mean|talk|say|is|and|of|in)[a-z'’-]+)?)(?:\s+(?:ayah|ayat|verse)?\s*(\d{1,3}))?/i); if (m) { const p = m[2] ? parseReference(`${m[1]} ${m[2]}`) : null; if (p) return [p.ayah]; const s = matchSurahs(m[1])[0]; if (s) return Array.from({ length: Math.min(8, s.count) }, (_, i) => s.first + i); }
  return [];
}
/** Looks up everything an answer may use, before any model is asked. It can speak only from what is found here. */
export async function gather(question: string, before: string | undefined, note: (s: Source) => void, more?: { searches?: string[]; ayahs?: string[]; tafsir?: string[] }): Promise<{ context: string; ayahs: number[] }> {
  const short = question.split(/\s+/).length < 6 && before; const about = short ? `${before} ${question}` : question; const named = pointed(question).length ? pointed(question) : short ? pointed(before!) : [];
  const asked = (more?.ayahs ?? []).flatMap((x) => pointed(String(x))).slice(0, 14); const sought = (more?.searches ?? []).slice(0, 5).flatMap((x) => [...searchMeaning(String(x), 5), ...searchText(String(x), ['hilali', 'sahih'], 3)].map((h) => h.ayah)); const story = known(question).length ? known(question) : short ? known(before!) : []; const near = searchMeaning(about, named.length || story.length ? 4 : 9).map((h) => h.ayah); const exact = searchText(question, ['hilali', 'sahih'], 3).map((h) => h.ayah); const ayahs = [...new Set([...asked, ...sought, ...named, ...story, ...near, ...exact])].slice(0, more ? 32 : story.length ? 30 : 14);
  const t = await loadTranslation('hilali'); const m = translationById('hilali'); if (m) note({ kind: 'translation', title: m.title, detail: m.author }); if (!named.length) note({ kind: 'search', title: 'Meaning search', detail: `${ayahs.length} ayahs` });
  let context = `AYAHS (translation: ${m?.title ?? 'English'})\n${ayahs.map((i) => `${keyOf(i)} (${surahOf(i).name}): ${t?.[i] ?? ''}`).join('\n')}`;
  const chosen = (more?.tafsir ?? []).flatMap((x) => pointed(String(x)).slice(0, 1)).slice(0, 3); const wants = chosen.length ? chosen : named.length ? [named[0], ...(named.length > 1 && named.length < 5 ? [named[named.length - 1]] : [])] : ayahs.slice(0, story.length ? 1 : 2); const size = named.length === 1 ? 5200 : 2400; const seen = new Set<string>();
  for (const i of wants) { const src = TAFSIRS[0]; try { const p = await tafsir(src.id, keyOf(i)); if (seen.has(p.covers[0])) continue; seen.add(p.covers[0]); const text = p.blocks.map((b) => b.text).join('\n'); if (!text) continue; note({ kind: 'tafsir', title: src.name, detail: `On ${keyOf(i)}`, ayah: i, tafsir: src.id }); context += `\n\nTAFSIR: ${src.name}, ${src.author}, on ${p.covers[0]}${p.covers.length > 1 ? ` to ${p.covers[p.covers.length - 1]}` : ''}\n${text.slice(0, size)}${text.length > size ? '\n[Shortened]' : ''}`; } catch { /* offline or no entry: the ayahs still stand */ } }
  return { context: context.slice(0, 13500), ayahs };
}
/** Reads the text out of an OpenAI-style stream, however the pieces are cut. */
export class StreamText { private buf = ''; private raw: { name: string; args: string }[] = [];
  /** What the model asked the app to do. A request that arrives broken is left out. */
  get calls(): Call[] { return this.raw.filter(Boolean).flatMap((r) => { try { const input = JSON.parse(r.args || '{}') as unknown; return r.name && input && typeof input === 'object' ? [{ name: r.name, input: input as Record<string, unknown> }] : []; } catch { return []; } }); }
  done = false; error = ''; constructor(private onText: (t: string) => void) {}
  push(chunk: string) { this.buf += chunk; let i; while ((i = this.buf.indexOf('\n')) >= 0) { const l = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1); if (!l.startsWith('data:')) continue; const d = l.slice(5).trim(); if (d === '[DONE]') { this.done = true; continue; } try { const x = JSON.parse(d) as { choices?: { delta?: { content?: string | null; tool_calls?: { index?: number; function?: { name?: string; arguments?: string } }[] }; finish_reason?: string | null }[]; error?: { message?: string } }; if (x.error) this.error = x.error.message ?? 'busy'; const c = x.choices?.[0]; if (c?.delta?.content) this.onText(c.delta.content); for (const k of c?.delta?.tool_calls ?? []) { const at = k.index ?? 0; const one = (this.raw[at] ??= { name: '', args: '' }); if (k.function?.name && !one.name) one.name = k.function.name; one.args += k.function?.arguments ?? ''; } if (c?.finish_reason) this.done = true; } catch { /* a comment or a keep-alive */ } } }
}
const LOOK_UP = { name: 'look_up', description: 'Search the Quran and tafsir again when the REFERENCES do not hold what is needed. Use it instead of saying you could not find something.', input_schema: { type: 'object', properties: { searches: { type: 'array', items: { type: 'string' }, description: 'Up to 5 short searches in plain English, each on a different idea or synonym, such as "Moses parting the sea"' }, ayahs: { type: 'array', items: { type: 'string' }, description: 'Ayahs or ranges you know are relevant, such as 28:7 or 28:3-13' }, tafsir: { type: 'array', items: { type: 'string' }, description: 'Up to 3 ayahs whose tafsir is needed' } } } };
/** Separates the answer from the follow-up questions written on its last line, and hides any thinking aloud. */
export function tidy(raw: string): { text: string; next: string[] } {
  let t = raw.replace(/<think>[\s\S]*?(<\/think>|$)/g, ''); const i = t.search(/(^|\n)\s*>>/); let next: string[] = [];
  if (i >= 0) { next = t.slice(i).replace(/^\s*>>/, '').replace(/\n\s*>>/g, '|').split('|').map((x) => x.replace(/^[\s"“*-]+|["”*\s]+$/g, '')).filter((x) => x.length > 3 && x.length < 90).slice(0, 3); t = t.slice(0, i); } return { text: t.trim(), next };
}
export async function ask(question: string, history: Turn[], context: string, onText: (t: string) => void, signal?: AbortSignal, more: { app?: string; again?: boolean } = {}): Promise<{ model: string; calls: Call[] }> {
  const tools = [...ACTION_TOOLS, ...(more.again ? [] : [LOOK_UP])].map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.input_schema } }));
  let r; try { r = await streamFetch(URL_ASK, { method: 'POST', signal, headers: await head(), body: JSON.stringify({ question, history: history.slice(-8), context, app: more.app, tools }) }); } catch (e) { if (signal?.aborted) throw e; throw new AiError('No connection. Search, reading and memorising still work without it.', 'network'); }
  if (!r.ok || !r.body) { const e = ((await r.json().catch(() => ({}))) as { error?: string }).error; if (e === 'off') throw new AiError('Written answers are not switched on yet.', 'off'); if (e === 'limit') throw new AiError('That is all the questions for today. More tomorrow, in shāʾ Allāh.', 'limit'); throw new AiError(e === 'busy' ? 'The companion is busy just now. Try again in a minute.' : e || 'Something went wrong. Ask again.', 'other'); }
  const reader = r.body.getReader(); const dec = new TextDecoder(); let got = ''; const p = new StreamText((t) => { got += t; onText(t); }); for (;;) { const { done, value } = await reader.read(); if (done) break; p.push(dec.decode(value, { stream: true })); } p.push('\n');
  if (p.error || (!got.trim() && !p.calls.length)) throw new AiError('The answer was cut off. Ask again.', 'other'); return { model: r.headers.get('x-model') ?? 'unknown', calls: p.calls };
}
export async function sendFeedback(f: { good: boolean; question: string; context: string; answer: string; model: string }) { const r = await fetch(URL_ASK, { method: 'POST', headers: await head(), body: JSON.stringify({ feedback: f }) }); if (!r.ok) throw new Error('Could not be sent.'); }
export const surahCount = SURAHS.length;
