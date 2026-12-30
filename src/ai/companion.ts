import { fetch as streamFetch } from 'expo/fetch';
import { ACCOUNT_KEY, ACCOUNT_URL } from '../account/config';
import { token } from '../account/session';
import { SURAHS, indexOf, indexOfKey, keyOf, matchSurahs, parseReference, surahOf } from '../data/quran';
import { PREVIEW, TAFSIRS, tafsir } from '../data/quranCom';
import { searchMeaning, searchText } from '../data/search';
import { loadTranslation, translationById } from '../data/translations';

/** Study answers come from open models, reached through the app's own server. Which model answers can change there at any time. */
export interface Source { kind: 'tafsir' | 'translation' | 'lexicon' | 'search'; title: string; detail: string; ayah?: number; tafsir?: number }
export interface Turn { role: 'user' | 'assistant'; content: string }
export class AiError extends Error { constructor(message: string, readonly kind: 'off' | 'limit' | 'network' | 'other') { super(message); } }
const URL_ASK = `${ACCOUNT_URL}/functions/v1/ask`; const head = async () => { const t = await token(); return { 'content-type': 'application/json', apikey: ACCOUNT_KEY, ...(t ? { authorization: `Bearer ${t}` } : {}) }; };
let status: Promise<boolean> | null = null;
export const companionOn = (): Promise<boolean> => (status ??= PREVIEW ? Promise.resolve(false) : fetch(URL_ASK, { headers: { apikey: ACCOUNT_KEY } }).then((r) => r.json() as Promise<{ on: boolean }>).then((x) => x.on).catch(() => { status = null; return false; }));

const NAMED: [RegExp, string][] = [[/ay(at|ah)\s*(al|ul)?[\s-]*kurs/i, '2:255'], [/throne verse/i, '2:255'], [/verse of light|ay(at|ah)\s*(an|al)?[\s-]*nur\b/i, '24:35'], [/آية الكرسي|اية الكرسي/, '2:255'], [/آية النور/, '24:35']];
/** The ayahs a question plainly points at: 2:255, "Yusuf 87", "last two of Baqarah", or a surah by name. */
export function pointed(q: string): number[] {
  for (const [r, k] of NAMED) if (r.test(q)) return [indexOfKey(k)!];
  const refs = [...q.matchAll(/\b(\d{1,3})\s*:\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\b/g)].flatMap((m) => { const a = indexOf(+m[1], +m[2]); const b = m[3] ? indexOf(+m[1], +m[3]) : a; return a === null ? [] : Array.from({ length: Math.min(8, Math.max(0, (b ?? a) - a) + 1) }, (_, i) => a + i); }); if (refs.length) return refs.slice(0, 10);
  const m = q.match(/\b(?:surah|surat|sura|soorah)\s+([a-z'’ʿ-]+(?:\s(?!about|teach|mean|talk|say|is|and|of|in)[a-z'’-]+)?)(?:\s+(?:ayah|ayat|verse)?\s*(\d{1,3}))?/i); if (m) { const p = m[2] ? parseReference(`${m[1]} ${m[2]}`) : null; if (p) return [p.ayah]; const s = matchSurahs(m[1])[0]; if (s) return Array.from({ length: Math.min(8, s.count) }, (_, i) => s.first + i); }
  return [];
}
/** Looks up everything an answer may use, before any model is asked. It can speak only from what is found here. */
export async function gather(question: string, before: string | undefined, note: (s: Source) => void): Promise<{ context: string; ayahs: number[] }> {
  const short = question.split(/\s+/).length < 6 && before; const about = short ? `${before} ${question}` : question; const named = pointed(question).length ? pointed(question) : short ? pointed(before!) : [];
  const near = searchMeaning(about, named.length ? 4 : 9).map((h) => h.ayah); const exact = searchText(question, ['hilali', 'sahih'], 3).map((h) => h.ayah); const ayahs = [...new Set([...named, ...near, ...exact])].slice(0, 14);
  const t = await loadTranslation('hilali'); const m = translationById('hilali'); if (m) note({ kind: 'translation', title: m.title, detail: m.author }); if (!named.length) note({ kind: 'search', title: 'Meaning search', detail: `${ayahs.length} ayahs` });
  let context = `AYAHS (translation: ${m?.title ?? 'English'})\n${ayahs.map((i) => `${keyOf(i)} (${surahOf(i).name}): ${t?.[i] ?? ''}`).join('\n')}`;
  const wants = named.length ? [named[0], ...(named.length > 1 && named.length < 5 ? [named[named.length - 1]] : [])] : ayahs.slice(0, 2); const size = named.length === 1 ? 5200 : 2400; const seen = new Set<string>();
  for (const i of wants) { const src = TAFSIRS[0]; try { const p = await tafsir(src.id, keyOf(i)); if (seen.has(p.covers[0])) continue; seen.add(p.covers[0]); const text = p.blocks.map((b) => b.text).join('\n'); if (!text) continue; note({ kind: 'tafsir', title: src.name, detail: `On ${keyOf(i)}`, ayah: i, tafsir: src.id }); context += `\n\nTAFSIR: ${src.name}, ${src.author}, on ${p.covers[0]}${p.covers.length > 1 ? ` to ${p.covers[p.covers.length - 1]}` : ''}\n${text.slice(0, size)}${text.length > size ? '\n[Shortened]' : ''}`; } catch { /* offline or no entry: the ayahs still stand */ } }
  return { context: context.slice(0, 13500), ayahs };
}
/** Reads the text out of an OpenAI-style stream, however the pieces are cut. */
export class StreamText { private buf = ''; done = false; error = ''; constructor(private onText: (t: string) => void) {}
  push(chunk: string) { this.buf += chunk; let i; while ((i = this.buf.indexOf('\n')) >= 0) { const l = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1); if (!l.startsWith('data:')) continue; const d = l.slice(5).trim(); if (d === '[DONE]') { this.done = true; continue; } try { const x = JSON.parse(d) as { choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[]; error?: { message?: string } }; if (x.error) this.error = x.error.message ?? 'busy'; const c = x.choices?.[0]; if (c?.delta?.content) this.onText(c.delta.content); if (c?.finish_reason) this.done = true; } catch { /* a comment or a keep-alive */ } } }
}
export async function ask(question: string, history: Turn[], context: string, onText: (t: string) => void, signal?: AbortSignal): Promise<string> {
  let r; try { r = await streamFetch(URL_ASK, { method: 'POST', signal, headers: await head(), body: JSON.stringify({ question, history: history.slice(-4), context }) }); } catch (e) { if (signal?.aborted) throw e; throw new AiError('No connection. Search, reading and memorising still work without it.', 'network'); }
  if (!r.ok || !r.body) { const e = ((await r.json().catch(() => ({}))) as { error?: string }).error; if (e === 'off') throw new AiError('Written answers are not switched on yet.', 'off'); if (e === 'limit') throw new AiError('That is all the questions for today. More tomorrow, in shāʾ Allāh.', 'limit'); throw new AiError(e === 'busy' ? 'The companion is busy just now. Try again in a minute.' : e || 'Something went wrong. Ask again.', 'other'); }
  const reader = r.body.getReader(); const dec = new TextDecoder(); let got = ''; const p = new StreamText((t) => { got += t; onText(t); }); for (;;) { const { done, value } = await reader.read(); if (done) break; p.push(dec.decode(value, { stream: true })); } p.push('\n');
  if (p.error || !got.trim()) throw new AiError('The answer was cut off. Ask again.', 'other'); return r.headers.get('x-model') ?? 'unknown';
}
export async function sendFeedback(f: { good: boolean; question: string; context: string; answer: string; model: string }) { const r = await fetch(URL_ASK, { method: 'POST', headers: await head(), body: JSON.stringify({ feedback: f }) }); if (!r.ok) throw new Error('Could not be sent.'); }
export const surahCount = SURAHS.length;
