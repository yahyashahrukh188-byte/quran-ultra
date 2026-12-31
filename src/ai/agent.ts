import { fetch as streamFetch } from 'expo/fetch';
import { ACCOUNT_KEY, ACCOUNT_URL } from '../account/config';
import { token } from '../account/session';
import { PREVIEW } from '../data/quranCom';
import type { Done } from './actions';
import { useSettings } from '../state/settings';
import { OPEN_HOST, OPEN_MODELS, SYSTEM, WIDE_HOST, WIDE_MODELS } from './brain';
import { AiError, StreamText, gather, tidy, type Call, type Source, type Turn } from './companion';
import { ALL_TOOLS, around, looks, runTool } from './tools';

/**
 * The assistant works in steps: it thinks, uses the app's tools, reads what they answer, and goes on until the request
 * is dealt with. It speaks to free open models straight from this device, so everyone has their own allowance, and
 * falls back to the app's server when none of them has room.
 */
interface Step { role: 'user' | 'assistant' | 'tool'; content: string; tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[]; tool_call_id?: string }
interface Said { model: string; calls: Call[]; text: string }
const resting = new Map<string, number>();
const alive = (s?: AbortSignal) => { if (s?.aborted) throw new DOMException('Stopped', 'AbortError'); };

/** Reads one answer. Null when the model gave nothing, so that another can be asked. */
async function listen(url: string, headers: Record<string, string>, body: object, model: string, onText: (whole: string) => void, signal?: AbortSignal): Promise<Said | { status: number; error?: string }> {
  const stop = new AbortController(); const end = () => stop.abort(); signal?.addEventListener('abort', end); let quiet = setTimeout(end, 24000);
  try {
    const r = await streamFetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: stop.signal }); if (!r.ok || !r.body) return { status: r.status, error: ((await r.json().catch(() => ({}))) as { error?: string }).error };
    const reader = r.body.getReader(); const dec = new TextDecoder(); let got = ''; const p = new StreamText((t) => { got += t; onText(got); });
    for (;;) { const { done, value } = await reader.read(); if (done) break; clearTimeout(quiet); quiet = setTimeout(end, 20000); p.push(dec.decode(value, { stream: true })); } p.push('\n');
    if (p.error || (!got.trim() && !p.calls.length)) return { status: 502 }; return { model: r.headers.get('x-model') ?? model, calls: p.calls, text: got };
  } catch { alive(signal); return { status: 0 }; } finally { clearTimeout(quiet); signal?.removeEventListener('abort', end); }
}
async function think(steps: Step[], app: string, onText: (whole: string) => void, onWait: () => void, signal?: AbortSignal): Promise<Said> {
  const messages = (now: string) => [{ role: 'system', content: `${SYSTEM}\n\nAPP NOW\n${now}` }, ...steps]; const bare = app.split('\nWhat you remember')[0]; const wide = useSettings.getState().wideAI;
  const doors = [...OPEN_MODELS.map(([model, extra]) => ({ url: OPEN_HOST, model, extra, now: app })), ...(wide ? WIDE_MODELS.map((model) => ({ url: WIDE_HOST, model, extra: {} as Record<string, unknown>, now: bare })) : [])]; let last: string | undefined; let offline = 0;
  for (let round = 0; round < 3; round++) {
    for (const { url, model, extra, now } of doors) {
      if ((resting.get(model) ?? 0) > Date.now()) continue; alive(signal); const r = await listen(url, {}, { model, messages: messages(now), tools: ALL_TOOLS, tool_choice: 'auto', stream: true, temperature: 0.4, max_tokens: 4000, ...extra }, model, onText, signal); if ('calls' in r) return r; onText('');
      if (r.status === 0) { if (++offline >= 2) break; } resting.set(model, Date.now() + (r.status === 429 ? 25000 : r.status === 400 || r.status === 404 ? 3600000 : 60000));
    }
    alive(signal); const t = await token(); const r = await listen(`${ACCOUNT_URL}/functions/v1/ask`, { apikey: ACCOUNT_KEY, ...(t ? { authorization: `Bearer ${t}` } : {}) }, { question: steps.findLast((s) => s.role === 'user')?.content.slice(-1000) ?? '', messages: steps, app, tools: ALL_TOOLS }, 'server', onText, signal); if ('calls' in r) return r; onText(''); last = r.error;
    if (r.status === 0 && offline) throw new AiError('No connection. Reading, searching and saved recitations still work.', 'network'); if (last === 'limit') throw new AiError('That is all the questions for today. More tomorrow, in shāʾ Allāh.', 'limit'); if (round < 2) { onWait(); await new Promise((z) => setTimeout(z, 7000)); }
  }
  throw new AiError('Every model is busy this minute. Try again shortly.', 'other');
}
export interface Hooks { onText: (t: string) => void; onStep: (s: string) => void; onDone: (d: Done[]) => void; note: (s: Source) => void }
export interface Outcome { text: string; next: string[]; done: Done[]; model: string; context: string }
const SAYING: Record<string, string> = { search_quran: 'Searching the Quran', read_ayahs: 'Reading those ayahs', look_at_app: 'Looking at your progress', suggest_recitations: 'Thinking of what you like' };
export const assistantOn = () => !PREVIEW;
export async function work(question: string, history: Turn[], h: Hooks, signal?: AbortSignal): Promise<Outcome> {
  const before = history.filter((m) => m.role === 'user').at(-1)?.content; const found = await gather(question, before, h.note); let context = found.context; const done: Done[] = []; let model = '';
  const steps: Step[] = [...history.slice(-10).map((m) => ({ role: m.role, content: m.content.slice(0, 1600) })), { role: 'user', content: `${question}\n\n(REFERENCES the app found, which may miss the point:\n${found.context.slice(0, 11000)})` }];
  for (let n = 0; n < 6; n++) {
    h.onStep(n ? 'Putting it together' : 'Thinking'); const r = await think(steps, around(), (t) => h.onText(tidy(t).text), () => h.onStep('Waiting for a free moment'), signal); model = r.model; const t = tidy(r.text);
    if (!r.calls.length || n === 5) return { text: t.text, next: t.next, done, model, context };
    const calls = r.calls.slice(0, 8).map((c, i) => ({ ...c, id: `call_${n}_${i}` })); steps.push({ role: 'assistant', content: r.text, tool_calls: calls.map((c) => ({ id: c.id, type: 'function', function: { name: c.name, arguments: JSON.stringify(c.input) } })) }); let failed = false; const reading = calls.some((c) => looks(c.name)); if (reading) h.onText('');
    for (const c of calls) { alive(signal); if (SAYING[c.name]) h.onStep(SAYING[c.name]); let seen: string; try { const x = await runTool(c.name, c.input, h.note); seen = x.seen; if (x.done) { done.push(x.done); h.onDone([...done]); } } catch (e) { failed = true; seen = `It did not work: ${e instanceof Error ? e.message : 'unknown reason'}`; if (n >= 2) { done.push({ text: seen.replace('It did not work: ', ''), failed: true }); h.onDone([...done]); } } if (looks(c.name)) context += `\n\n${seen}`; steps.push({ role: 'tool', tool_call_id: c.id, content: seen }); }
    // Everything asked for has been done and there is nothing to read: no need for another round.
    if (!failed && !reading && t.text) return { text: t.text, next: t.next, done, model, context }; if (!failed && !reading && calls.every((c) => c.name !== 'remember')) return { text: '', next: [], done, model, context };
  }
  return { text: '', next: [], done, model, context };
}
