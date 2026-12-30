import type { ApiMessage, Events } from './claude';
import { AiError, SYSTEM, label } from './claude';
import { TOOLS, runTool } from './tools';
import { runAction, isAction } from './actions';

/** When the app is opened as a page inside Claude, Claude itself can answer, on the viewer's own account and with no key. */
interface Sample { (input: { role: string; content: string }[], o: object): Promise<{ text: string }> }
let ready: Promise<Sample | null> | null = null;
export const hostClaude = (): Promise<Sample | null> => (ready ??= (async () => { const c = (globalThis as { claude?: { use?: (n: string) => Promise<unknown> } }).claude; if (!c?.use) return null; try { return (await c.use('sample')) as Sample | null; } catch { return null; } })());
export async function askHost(sample: Sample, history: ApiMessage[], e: Events) {
  const messages = history.map((m) => ({ role: m.role, content: String(m.content) })); messages[0] = { ...messages[0], content: `${SYSTEM}\n\nTafsir and word meanings cannot be fetched on this preview page. If you need them, say that they load in the installed app, and work from the translations.\n\n---\n\n${messages[0].content}` };
  let seen = 0;
  const tools = TOOLS.map((t) => ({ name: t.name, description: t.description, inputSchema: t.input_schema, execute: async (input: Record<string, unknown>) => { e.onStep(label(t.name, input)); if (isAction(t.name)) { const d = await runAction(t.name, input); e.onDone(d); return d.text; } return (await runTool(t.name, input, e.onSource)).slice(0, 12000); } }));
  try { const r = await sample(messages, { tools, signal: e.signal, modelTier: 'default', cache: false, onText: ({ text }: { text: string }) => { if (text === 'Thinking...') return; const add = text.slice(seen); seen = text.length; if (add) e.onText(add); } }); if (r.text.length > seen) e.onText(r.text.slice(seen)); }
  catch (x) { const err = x as { code?: string; message?: string }; throw new AiError(err.code === 'not_granted' ? 'Claude was not allowed to answer on this page. Reload it and choose Allow to try again.' : err.code === 'rate_limited' ? 'Your Claude limit was reached. Try again a little later.' : err.message ?? 'Claude could not answer just now.', err.code === 'rate_limited' ? 'limit' : 'other'); }
}
