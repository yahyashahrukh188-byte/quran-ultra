import { createClient, type User } from '@supabase/supabase-js';
import { BUILT_IN, CUSTOM, PLAIN, normalise, type Bag, type Block, type Look } from '../src/design/look';
import { PIECES, PROPS, type PageId, type PieceId } from '../src/design/parts';
import { copy, uid } from './ui';
declare const APP_URL: string, API_URL: string, API_KEY: string;
export const app = APP_URL, api = API_URL, key = API_KEY; export const shared = /(^|\.)githack\.com$/.test(location.hostname);
export const db = createClient(API_URL, API_KEY, { auth: { persistSession: !shared, autoRefreshToken: true, storageKey: 'studio' } });
export interface Live { doc: unknown; until: string | null; version: number; at: string; name: string | null; engine: number }
export type Device = 'phone' | 'tablet' | 'desk';
/** Everything open in the studio. `doc` is the whole package that gets published: the main design, and the ones the calendar can bring in. */
export const S = { doc: copy(PLAIN) as Look, cur: '', id: null as string | null, light: false, sel: [] as string[], page: 'home' as PageId | 'read', device: 'phone' as Device, zoom: 1, grid: false, several: false, trying: false, follow: false, sim: null as number | null, big: false, tab: 'add', urls: {} as Record<string, string>, live: null as Live | null, user: null as User | null, saved: '', cloud: '' };
export const hooks = { show: () => {}, panel: () => {}, /** After a change to the design: only panels that show the design itself. */ soft: () => {}, inspect: () => {}, head: () => {}, page: null as null | ((p: PageId | 'read') => void) }; export const all = () => { hooks.head(); hooks.panel(); hooks.inspect(); };
/** The design being worked on. */
export const L = (): Look => (S.cur && S.doc.season?.themes[S.cur]) || S.doc;
let past: string[] = [], future: string[] = [], last = JSON.stringify(S.doc), timer = 0, cloud = 0;
const keep = () => { try { localStorage.setItem('studio-draft', JSON.stringify({ look: S.doc, id: S.id, cur: S.cur, at: Date.now(), v: 3 })); } catch { /* full or blocked */ } clearTimeout(cloud); if (S.user) cloud = window.setTimeout(() => void autosave(), 5000); };
/** The draft is also kept in the database, so it is there on another device. It is never shown to readers. */
async function autosave() { const now = JSON.stringify(S.doc); if (now === S.cloud || now.length > 195000) return; const row = { kind: 'draft', name: `draft ${S.user!.id}`, doc: { look: S.doc, id: S.id, cur: S.cur, at: Date.now() }, updated_at: new Date().toISOString() }; const { data } = await db.from('studio_kit').select('id').eq('kind', 'draft').eq('name', row.name).limit(1); const r = data?.[0] ? await db.from('studio_kit').update(row).eq('id', data[0].id) : await db.from('studio_kit').insert(row); if (!r.error) S.cloud = now; }
/** Every change goes through here: it is remembered for undo, kept as a draft, and shown at once. Sliding and typing count as one step. */
export function change(f: (l: Look) => void, quiet = false) { f(L()); noted(); hooks.show(); hooks.head(); if (!quiet) { hooks.soft(); hooks.inspect(); } }
/** A change to the whole package rather than to one design. */
export function pack(f: (d: Look) => void) { f(S.doc); if (S.cur && !S.doc.season?.themes[S.cur]) S.cur = ''; noted(); hooks.show(); all(); }
function noted() { const now = JSON.stringify(S.doc); if (now !== last) { if (!timer) past.push(last); clearTimeout(timer); timer = window.setTimeout(() => { timer = 0; }, 600); if (past.length > 100) past.shift(); future = []; last = now; } keep(); }
/** Ends a slide or a drag, so the next change is a step of its own. */
export const settle = () => { clearTimeout(timer); timer = 0; };
function step(from: string[], to: string[]) { const x = from.pop(); if (!x) return; to.push(last); last = x; S.doc = JSON.parse(x) as Look; if (S.cur && !S.doc.season?.themes[S.cur]) S.cur = ''; S.sel = S.sel.filter((i) => i.startsWith('p:') || L().home.some((b) => `b:${b.id}` === i)); settle(); keep(); hooks.show(); all(); }
export const undo = () => step(past, future), redo = () => step(future, past); export const can = () => ({ undo: past.length > 0, redo: future.length > 0 });
export function load(l: Look, id: string | null) { past.push(last); S.doc = copy(l); S.id = id; S.cur = ''; S.sel = []; last = JSON.stringify(S.doc); S.saved = id ? last : ''; settle(); keep(); hooks.show(); all(); }
/** Puts another design in place of the one being worked on, and leaves the calendar and the other designs as they are. */
export function wear(l: Look) { const n = copy(l); const season = S.cur ? undefined : S.doc.season; delete n.season; change((x) => { for (const k of Object.keys(x)) delete (x as unknown as Bag)[k]; Object.assign(x, n, season ? { season } : {}); }, true); S.sel = []; all(); }
export async function restore() {
  interface Kept { look: unknown; id: string | null; cur?: string; at?: number; v?: number } let best = null as Kept | null; try { const d = JSON.parse(localStorage.getItem('studio-draft') ?? 'null') as Kept | null; if (d && ((d.v ?? 0) >= 2 || d.id)) best = d; } catch { /* start fresh */ }
  if (S.user) { const { data } = await db.from('studio_kit').select('doc').eq('kind', 'draft').eq('name', `draft ${S.user.id}`).limit(1); const d = data?.[0]?.doc as Kept | undefined; if (d && (d.at ?? 0) > (best?.at ?? 0)) best = d; }
  if (best) { S.doc = normalise(best.look); S.id = best.id; S.cur = best.cur && S.doc.season?.themes[best.cur] ? best.cur : ''; } last = JSON.stringify(S.doc); S.saved = S.id ? last : ''; past = []; future = [];
}
export const label = (b: Block) => b.label || (b.type in BUILT_IN ? BUILT_IN[b.type as keyof typeof BUILT_IN] : b.title || (b.type === 'deco' ? PROPS.deco[0].of![String(b.props?.kind ?? 'crescent')] : CUSTOM[b.type as keyof typeof CUSTOM]));
export const name = (s: string) => (s.startsWith('p:') ? PIECES[s.slice(2) as PieceId] : (() => { const b = block(s); return b ? label(b) : ''; })());
export const block = (s: string) => (s.startsWith('b:') ? L().home.find((b) => b.id === s.slice(2)) : undefined); export const blocks = () => S.sel.map(block).filter((b): b is Block => !!b);
/** Choosing one of a group chooses all of it. */
export function select(ids: string[], more = false) { const out = new Set(more ? S.sel : []); for (const i of ids) { if (more && out.has(i)) { out.delete(i); continue; } out.add(i); const g = block(i)?.group; if (g) for (const b of L().home) if (b.group === g && !b.hidden) out.add(`b:${b.id}`); } S.sel = [...out]; if (S.sel.length) S.big = false; hooks.soft(); hooks.inspect(); }
/** On a tablet or a computer a part can have a look of its own. */
export const wide = (b: Block) => S.device !== 'phone' && !!b.wide;
export const styleOf = (b: Block): Bag => (wide(b) ? { ...b.style, ...b.wide!.style } : b.style ?? {}); export const freeOf = (b: Block) => (wide(b) ? b.wide!.free ?? b.free : b.free);
export function setStyle(b: Block, k: string, v: Bag[string] | undefined) { const t = wide(b) ? (b.wide!.style ??= {}) : (b.style ??= {}); if (v === undefined) delete t[k]; else t[k] = v; if (!wide(b) && !Object.keys(t).length) delete b.style; }
export function setFree(b: Block, f: Block['free']) { if (wide(b)) b.wide!.free = f; else if (f) b.free = f; else delete b.free; }
/** Colours one part the way that suits it: its drawing when it is one, its card when it has one. */
export function paintPart(b: Block, c: string) { if (['deco', 'moon', 'greet', 'progress'].includes(b.type)) (b.props ??= {}).tint = c; else { delete b.tint; setStyle(b, 'bg', c); } }
export const isNatural = (t: string) => ['deco', 'image', 'greet', 'progress', 'art'].includes(t);
export const fresh = (type: Block['type'], more: Partial<Block> = {}): Block => ({ id: uid(type), type, ...(['card', 'words', 'art', 'space'].includes(type) ? { fill: 'card' as const, align: 'left' as const, size: type === 'space' ? 24 : 120, move: 'none' as const } : {}), ...(type === 'card' ? { title: 'New card', text: 'Write something here' } : type === 'words' ? { title: 'New words' } : {}), ...more });
