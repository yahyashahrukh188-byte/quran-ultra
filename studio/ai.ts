import { OPEN_HOST, OPEN_MODELS, WIDE_HOST, WIDE_MODELS } from '../src/ai/brain';
import { BRIEF, normalise, suit, type Look } from '../src/design/look';
const rest = new Map<string, number>();
/** The first whole JSON object in an answer. */
export function firstJson(t: string): Record<string, unknown> | null { for (let i = t.indexOf('{'); i >= 0; i = t.indexOf('{', i + 1)) { let deep = 0, str = false; for (let k = i; k < t.length; k++) { const c = t[k]; if (str) { if (c === '\\') k++; else if (c === '"') str = false; continue; } if (c === '"') str = true; else if (c === '{') deep++; else if (c === '}' && !--deep) { try { return JSON.parse(t.slice(i, k + 1).replace(/,\s*([}\]])/g, '$1')) as Record<string, unknown>; } catch { break; } } } } return null; }
/** Lays the AI's changes over the design. Colours are shifted until they can be read, and everything else is checked as usual. */
export function merge(now: Look, patch: Record<string, unknown>, notes: string[] = []): Look {
  const obj = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, string>) : {}); const next = { ...now, ...patch, dark: patch.dark ? suit('dark', { ...now.dark, ...obj(patch.dark) }) : now.dark, light: patch.light ? suit('light', { ...now.light, ...obj(patch.light) }) : now.light, name: typeof patch.name === 'string' ? patch.name : now.name };
  if ((obj(patch.dark).bg || obj(patch.light).bg) && !patch.scene && !patch.layers) next.scene = 'plain'; if ((patch.scene || obj(patch.dark).bg || obj(patch.light).bg) && !patch.layers) delete next.layers; return normalise(next, notes);
}
/** Asks free open models to change the design. No key and no account are needed. */
export async function ask(text: string, now: Look, chosen: string | null): Promise<{ look: Look; say: string }> {
  const messages = [{ role: 'system', content: `${BRIEF(now)}

For this conversation: return ONLY the top-level keys that change, as one JSON object. If you change "home", return the whole list with every part that should stay, keeping each "id". Add a key "say": one short plain sentence telling the owner what you changed. Make tasteful, complete choices: when asked for a mood or theme, set dark, light, scene, decor, round, and tints where they help.` }, { role: 'user', content: `${text.slice(0, 1500)}${chosen ? `\n(The owner has selected the part with id "${chosen}".)` : ''}` }];
  const doors = [...OPEN_MODELS.map(([model, extra]) => ({ url: OPEN_HOST, model, extra })), ...WIDE_MODELS.map((model) => ({ url: WIDE_HOST, model, extra: {} as Record<string, unknown> }))]; let offline = 0;
  for (const { url, model, extra } of doors) {
    if ((rest.get(model) ?? 0) > Date.now()) continue; const stop = new AbortController(); const late = setTimeout(() => stop.abort(), 45000);
    try { const r = await fetch(url, { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model, messages, temperature: 0.5, max_tokens: 5000, ...extra }) }); if (!r.ok) { rest.set(model, Date.now() + (r.status === 429 ? 30000 : 600000)); continue; } const j = (await r.json()) as { choices?: { message?: { content?: string } }[] }; const p = firstJson(j.choices?.[0]?.message?.content ?? ''); if (!p) continue; return { look: merge(now, p), say: typeof p.say === 'string' ? p.say.replace(/[<>]/g, '').slice(0, 200) : 'Done.' }; }
    catch { if (++offline >= 3) break; } finally { clearTimeout(late); }
  }
  throw new Error('The free AI is busy right now. Try again in half a minute, or say it more simply, such as “blue buttons” or “hide the circles”.');
}
