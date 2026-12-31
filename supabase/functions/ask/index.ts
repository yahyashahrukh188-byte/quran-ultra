import { createClient } from 'npm:@supabase/supabase-js@2';
import { OPEN_HOST, OPEN_MODELS, SYSTEM } from './brain.ts';

/**
 * The study companion's server. It talks to whichever open-model hosts have a key, in order, and moves on when one is
 * busy. To change provider, change a secret; the apps never need to know. Any OpenAI-compatible server works, including
 * your own trained model: set AI_BASE_URL, AI_API_KEY and AI_MODEL.
 */
const env = (k: string) => Deno.env.get(k)?.trim() ?? '';
interface Host { /** Works without a key, at a gentle pace. */ open?: boolean; name: string; url: string; key: string; model: string; extra?: Record<string, unknown> }
function hosts(): Host[] {
  const list: Host[] = []; const add = (h: Host) => { if ((h.key || h.open) && h.url && h.model) list.push(h); };
  add({ name: 'own', url: env('AI_BASE_URL').replace(/\/$/, ''), key: env('AI_API_KEY'), model: env('AI_MODEL') });
  for (const model of (env('GROQ_MODELS') || 'openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b').split(',')) add({ name: 'groq', url: 'https://api.groq.com/openai/v1', key: env('GROQ_API_KEY'), model: model.trim() });
  const account = env('CLOUDFLARE_ACCOUNT_ID'); if (account) add({ name: 'cloudflare', url: `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1`, key: env('CLOUDFLARE_API_TOKEN'), model: env('CLOUDFLARE_MODEL') || '@cf/openai/gpt-oss-120b' });
  add({ name: 'openrouter', url: 'https://openrouter.ai/api/v1', key: env('OPENROUTER_API_KEY'), model: env('OPENROUTER_MODEL') || 'openrouter/free' });
  // OVHcloud serves open models to anyone, two questions a minute for each model, and keeps nothing. Enough for testing; add a key above before launch.
  if (env('OPEN_MODELS') !== 'off') for (const [model, extra] of OPEN_MODELS) add({ name: 'ovh', open: true, url: OPEN_HOST.replace('/chat/completions', ''), key: '', model, extra });
  return list;
}
/** Waits until a model has really begun: words, or something for the app to do. Null when it ends or stalls without either. */
async function begun(r: Response, stop: AbortController): Promise<ReadableStream<Uint8Array> | string> {
  const reader = r.body!.getReader(); const dec = new TextDecoder(); const kept: Uint8Array[] = []; let seen = ''; const late = setTimeout(() => stop.abort(), 22000);
  try { for (;;) { const { done, value } = await reader.read(); if (done) return seen.slice(-300) || 'empty'; kept.push(value); seen += dec.decode(value, { stream: true }); if (/"content"\s*:\s*"(?!")/.test(seen) || /"tool_calls"\s*:\s*\[\s*\{/.test(seen)) break; } } catch (e) { return `stalled ${String(e).slice(0, 80)}`; } finally { clearTimeout(late); }
  return new ReadableStream({ start(c) { for (const k of kept) c.enqueue(k); }, async pull(c) { try { const { done, value } = await reader.read(); if (done) c.close(); else c.enqueue(value); } catch { c.close(); } }, cancel() { stop.abort(); } });
}
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
const admin = () => createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
async function who(req: Request) {
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer /, ''); const db = admin();
  if (jwt.split('.').length === 3) { const { data } = await db.auth.getUser(jwt); if (data.user) { const { data: p } = await db.from('premium').select('until').eq('user_id', data.user.id).maybeSingle(); return { id: data.user.id, cap: p && Date.parse(p.until) > Date.now() ? 600 : 240 }; } }
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim(); const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ip}|${env('SUPABASE_SERVICE_ROLE_KEY').slice(-24)}|${new Date().toISOString().slice(0, 10)}`));
  return { id: `ip:${[...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('')}`, cap: 150 };
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const list = hosts(); if (req.method === 'GET') return json(200, { on: list.length > 0 });
  if (req.method !== 'POST') return json(405, { error: 'Not allowed' });
  const raw = await req.text(); if (raw.length > 110000) return json(413, { error: 'That is too long.' });
  let b: Record<string, unknown>; try { b = JSON.parse(raw); } catch { return json(400, { error: 'Not understood.' }); }
  if (b.feedback) {
    const f = b.feedback as Record<string, unknown>; const row = { good: f.good === true, question: text(f.question, 1200), context: text(f.context, 16000), answer: text(f.answer, 8000), model: text(f.model, 120) }; if (!row.question || !row.answer) return json(400, { error: 'Nothing to keep.' });
    const me = await who(req); const { data } = await admin().rpc('take_question', { who: `fb:${me.id}`, cap: 60, everyone: 100000 }); if (typeof data !== 'number' || data < 0) return json(429, { error: 'Enough for today.' });
    const { error } = await admin().from('ai_feedback').insert(row); return error ? json(500, { error: 'Could not be saved.' }) : json(200, { ok: true });
  }
  const question = text(b.question, 1200).trim(); if (!question) return json(400, { error: 'Ask something first.' });
  if (!list.length) return json(503, { error: 'off' });
  const me = await who(req); const { data: left, error } = await admin().rpc('take_question', { who: me.id, cap: me.cap, everyone: Number(env('DAILY_LIMIT')) || 4000 });
  if (error) return json(500, { error: 'Something went wrong. Ask again.' }); if ((left as number) < 0) return json(429, { error: 'limit' });
  // A longer piece of work sends its own steps: what was asked, which tools were used and what they answered.
  const steps = (Array.isArray(b.messages) ? b.messages : []).slice(-30).filter((m) => m && ['user', 'assistant', 'tool'].includes(m.role)).map((m) => ({ role: m.role, content: text(m.content, 18000), ...(m.role === 'assistant' && Array.isArray(m.tool_calls) ? { tool_calls: m.tool_calls.slice(0, 8) } : {}), ...(m.role === 'tool' ? { tool_call_id: text(m.tool_call_id, 80) } : {}) }));
  const past = (Array.isArray(b.history) ? b.history : []).slice(-8).map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: text(m?.content, 1400) })).filter((m) => m.content);
  const system = { role: 'system', content: `${SYSTEM}\n\nAPP NOW\n${text(b.app, 2400) || 'Unknown'}` };
  const messages = steps.length ? [system, ...steps] : [system, ...past, { role: 'user', content: `REFERENCES\n${text(b.context, 16000) || 'None were found.'}\n\nQUESTION\n${question}` }];
  const tools = (Array.isArray(b.tools) ? b.tools : []).slice(0, 20); const useTools = tools.length && JSON.stringify(tools).length < 16000 ? { tools, tool_choice: 'auto' } : {};
  for (let round = 0; round < 2; round++) { let busy = false; if (round) await new Promise((r) => setTimeout(r, 5000));
  for (const h of list) {
    const stop = new AbortController(); const slow = setTimeout(() => stop.abort(), 20000); req.signal.addEventListener('abort', () => stop.abort());
    let r: Response; try {
      r = await fetch(`${h.url}/chat/completions`, { method: 'POST', signal: stop.signal, headers: { ...(h.key ? { authorization: `Bearer ${h.key}` } : {}), 'content-type': 'application/json' }, body: JSON.stringify({ model: h.model, messages, stream: true, temperature: 0.4, max_tokens: 2600, ...h.extra, ...useTools }) }); clearTimeout(slow);
    } catch (e) { clearTimeout(slow); console.log(h.name, h.model, 'no answer', String(e).slice(0, 120)); if (req.signal.aborted) return json(499, { error: 'Stopped.' }); continue; }
    if (r.status === 429) busy = true;
    if (!r.ok || !r.body) { console.log(h.name, h.model, r.status, (await r.text()).slice(0, 300)); continue; }
    const body = await begun(r, stop); if (typeof body === 'string') { console.log(h.name, h.model, 'gave nothing', body); continue; }
    console.log(h.name, h.model, 'answering'); return new Response(body, { headers: { ...cors, 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-model': h.model, 'access-control-expose-headers': 'x-model' } });
  } if (!busy || req.signal.aborted) break; }
  return json(503, { error: 'busy' });
});
