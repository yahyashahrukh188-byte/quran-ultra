import { SCENES, type Scene } from './sceneList';
import { ANIMATED, EASES, LAYER, LAYERS, PAGES, PIECE, PIECES, PROPS, STYLE, TRIGGERS, WIDGETS, type Field, type PageId, type PieceId } from './parts';
import { normaliseRules, normaliseWhen, type Rule, type When } from './when';
/**
 * A look is plain data: colours, shapes, movement, decoration and the order of the Home screen. The studio writes one and
 * every app reads it. It is checked here, in both places, so a mistake can never make the app unreadable, and nothing in
 * it can reach the Quran text: ayahs have no block, no colour and no font of their own to change.
 */
export type Decor = 'none' | 'lanterns' | 'crescent' | 'stars' | 'arches';
export type Move = 'none' | 'fade' | 'rise' | 'float' | 'glow' | 'sway' | 'turn';
export interface Colours { bg: string; card: string; text: string; soft: string; accent: string; second: string }
export interface Block { id: string; type: BlockType; hidden?: boolean; half?: boolean; title?: string; text?: string; button?: string; to?: string; fill?: 'card' | 'accent' | 'none'; align?: 'left' | 'center'; path?: string; size?: number; move?: Move; /** This part's own colour. Its words change with it so they stay clear. */ tint?: string; /** Kept from being moved by accident in the studio. */ lock?: boolean; /** Parts that move together. */ group?: string; /** The name it has in the studio. */ label?: string; props?: Bag; style?: Bag; anim?: Anim; when?: When; /** Put anywhere on the page instead of in the list. */ free?: Free; /** What is different on a tablet or a computer. */ wide?: { hidden?: boolean; style?: Bag; free?: Free } }
/** Values for the fields a part has (see parts.ts). */
export type Bag = Record<string, string | number | boolean>;
export interface Free { /** Middle of the part, in percent of the width. */ x: number; /** From the top of the page, in points. */ y: number; w: number; unit: 'px' | '%'; z: number; /** Lies behind the parts of the page. */ back?: boolean; /** Stays put while the page moves. */ fix?: boolean; /** Measured from the foot of the screen. Only with `fix`. */ foot?: boolean }
export interface Frame { at: number; x?: number; y?: number; s?: number; r?: number; o?: number }
export interface Anim { in?: keyof typeof ANIMATED.in; loop?: keyof typeof ANIMATED.loop | 'keys'; dur?: number; delay?: number; ease?: string; dist?: number; amount?: number; every?: number; /** How often it repeats. 0 never stops. */ times?: number; on?: keyof typeof TRIGGERS; keys?: Frame[] }
export interface Layer { id: string; type: string; off?: boolean; name?: string; props: Bag; when?: When }
export interface Season { themes: Record<string, Look>; rules: Rule[]; /** Readers may pick one of the published designs for themselves. */ choice: boolean; /** Days added to the calendar for everyone who has not set their own. */ shift: number }
export type Glass = 'solid' | 'calm' | 'clear';
export interface Look { v: 1; name: string; /** How see-through cards and bars are. */ glass: Glass; /** The background behind every page. */ scene: Scene; dark: Partial<Colours>; light: Partial<Colours>; round: number; dust: 'off' | 'quiet' | 'full'; decor: Decor; arrive: 'none' | 'fade' | 'rise'; greeting: string; home: Block[]; /** Dark or light whatever the reader chose, for designs that only work in one. */ mode?: 'dark' | 'light'; layers?: Layer[]; pages?: Partial<Record<PageId, { layers?: Layer[]; scene?: Scene; dark?: Partial<Colours>; light?: Partial<Colours> }>>; pieces?: Partial<Record<PieceId, Bag>>; /** Lettering of headings. */ type?: 'classic' | 'plain' | 'book'; /** Round ends on every button. */ pill?: boolean; /** Space between parts. */ gap?: number; /** Colours are mixed into buttons as a blend. */ shine?: string; season?: Season }
export const BUILT_IN = { greeting: 'Greeting and name', channel: 'My channel', continue: 'Continue reading', actions: 'Main buttons', prayer: 'Next prayer', rings: 'Today’s circles', khatm: 'Finish the Quran plan', ramadan: 'Ramadan times', ayah: 'Ayah of the day', bookmarks: 'Bookmarks', often: 'Often read surahs', foryou: 'For you', together: 'Groups and offline', topics: 'Topics', juz: 'Jump to a juz' } as const;
export const BASIC = { card: 'Card with a button', words: 'Words', art: 'Your own drawing', space: 'Empty space' } as const;
export const CUSTOM = { ...WIDGETS, ...BASIC } as const;
export type BlockType = keyof typeof BUILT_IN | keyof typeof CUSTOM;
export const ROUTES: Record<string, string> = { '/read': 'Read', '/quran': 'Surah list', '/listen': 'Listen', '/hifz': 'Memorise', '/recite': 'Recite to the app', '/study': 'Ask', '/groups': 'Groups', '/downloads': 'Offline', '/worship': 'Prayer times', '/khatm': 'Finish the Quran', '/insights': 'My progress', '/saved': 'Bookmarks', '/premium': 'Premium', '/reciters': 'Reciters' };
const b = (type: BlockType, more: Partial<Block> = {}): Block => ({ id: type, type, ...more });
export const PLAIN: Look = { v: 1, name: 'Everyday', glass: 'clear', scene: 'mix', dark: {}, light: {}, round: 18, dust: 'quiet', decor: 'none', arrive: 'fade', greeting: '', home: [b('greeting'), b('channel'), b('continue'), b('prayer'), b('ayah'), b('actions', { hidden: true }), b('foryou', { hidden: true }), b('rings', { hidden: true }), b('khatm', { hidden: true }), b('bookmarks', { hidden: true }), b('often', { hidden: true }), b('together', { hidden: true }), b('ramadan', { hidden: true }), b('topics', { hidden: true }), b('juz', { hidden: true })] };
export const RAMADAN: Look = { ...PLAIN, name: 'Ramadan', dark: { bg: '#07101F', card: '#101C31', text: '#F3EFE4', soft: '#B4BDCC', accent: '#E3B765', second: '#5FB9A0' }, light: { bg: '#F6F2E8', text: '#16233A', soft: '#4C5A72', accent: '#8A5F14' }, round: 22, decor: 'lanterns', arrive: 'rise', greeting: 'Ramadan Mubarak', home: [b('greeting'), b('channel'), b('ramadan'), b('continue'), b('actions'), b('foryou'), b('khatm'), b('ayah'), b('rings'), b('together'), b('bookmarks'), b('prayer', { hidden: true }), b('often', { hidden: true }), b('topics', { hidden: true }), b('juz', { hidden: true })] };
export const EID: Look = { ...PLAIN, name: 'Eid', dark: { bg: '#0B1512', card: '#13221D', text: '#F2EFE5', soft: '#B3C0B9', accent: '#DDBB6C' }, light: { bg: '#F7F5EC', text: '#17261F', soft: '#4D5F56', accent: '#6E5A12' }, round: 24, decor: 'crescent', arrive: 'rise', greeting: 'Eid Mubarak', home: PLAIN.home };
export const STARTERS = [PLAIN, RAMADAN, EID];

const HEX = /^#[0-9a-f]{6}$/i;
export const lum = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contrast = (x: string, y: string) => { const [a, c] = [lum(x), lum(y)].sort((p, q) => q - p); return (a + 0.05) / (c + 0.05); };
const BASE: Record<'dark' | 'light', Colours> = { dark: { bg: '#050506', card: '#121315', text: '#F0EADC', soft: '#B3ADA0', accent: '#C8AA70', second: '#4FB58C' }, light: { bg: '#F8F7F3', card: '#FFFFFF', text: '#1D1C1A', soft: '#57544C', accent: '#7F6226', second: '#1D6B4F' } };
/** Colours that stay readable. Anything that would not is put back, and said so. */
export function colours(kind: 'dark' | 'light', want: Partial<Colours>, notes: string[] = []): Colours {
  const base = BASE[kind]; const c = { ...base }; for (const k of Object.keys(base) as (keyof Colours)[]) if (typeof want[k] === 'string' && HEX.test(want[k]!)) c[k] = want[k]!;
  const say = (t: string) => notes.push(`${kind === 'dark' ? 'Dark' : 'Light'}: ${t}`);
  if (kind === 'dark' ? lum(c.bg) > 0.09 : lum(c.bg) < 0.6) { say(`the background was too ${kind === 'dark' ? 'bright' : 'dark'} for the Quran text, so the usual one was kept`); c.bg = base.bg; }
  if (kind === 'dark' ? lum(c.card) > 0.14 : lum(c.card) < 0.55) { say('the card colour was changed back so words stay readable'); c.card = base.card; }
  const fit = (k: 'text' | 'soft' | 'accent' | 'second', min: number, what: string) => { if (Math.min(contrast(c[k], c.bg), contrast(c[k], c.card)) < min) { say(`${what} were too faint, so the usual colour was kept`); c[k] = base[k]; } }; fit('text', 7, 'the words'); fit('soft', 4.5, 'the small words'); fit('accent', 3.6, 'buttons and highlights'); fit('second', 3.2, 'the second colour'); return c;
}
/** Moves a colour toward black or white, keeping its character, until it passes. */
export function toward(hex: string, light: boolean, ok: (h: string) => boolean): string { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); for (let k = 0; k <= 1; k += 0.02) { const h = `#${c.map((v) => Math.round(light ? v + (255 - v) * k : v * (1 - k)).toString(16).padStart(2, '0')).join('')}`.toUpperCase(); if (ok(h)) return h; } return light ? '#FFFFFF' : '#000000'; }
/** Takes any colours someone likes and shifts each one just enough to be readable, instead of refusing it. */
export function suit(kind: 'dark' | 'light', want: Partial<Colours>): Partial<Colours> {
  const w = Object.fromEntries(Object.entries(want).filter(([k, v]) => k in BASE[kind] && typeof v === 'string' && HEX.test(v))) as Partial<Colours>; const dark = kind === 'dark'; const c = { ...BASE[kind], ...w };
  if (w.bg) c.bg = toward(w.bg, !dark, (h) => (dark ? lum(h) <= 0.035 : lum(h) >= 0.78)); if (w.card) c.card = toward(w.card, !dark, (h) => (dark ? lum(h) <= 0.06 : lum(h) >= 0.82)); else if (w.bg) c.card = toward(c.bg, true, (h) => (dark ? lum(h) >= lum(c.bg) + 0.012 : lum(h) >= Math.min(0.98, lum(c.bg) + 0.1)));
  const clear = (k: 'text' | 'soft' | 'accent' | 'second', min: number) => { c[k] = toward(c[k], dark, (h) => Math.min(contrast(h, c.bg), contrast(h, c.card)) >= min + 0.05); }; clear('text', 7); clear('soft', 4.5); clear('accent', 3.6); clear('second', 3.2);
  return Object.fromEntries((Object.keys(c) as (keyof Colours)[]).filter((k) => c[k] !== BASE[kind][k]).map((k) => [k, c[k]]));
}
const pick = <T extends string>(v: unknown, of: readonly T[], or: T): T => (of.includes(v as T) ? (v as T) : or); const words = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n) : undefined) || undefined; const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
/** Quranic marks appear only in the mushaf. Words typed into a design may not pass for an ayah. */
const quranic = (t?: string) => (t && /[\u06d6-\u06ed\u0671\u08f0-\u08f2]/.test(t) ? undefined : t);
const ASSET = /^[\w-]{1,80}\.(png|jpe?g|webp|gif|avif|mp4|webm)$/i;
/** Keeps only the fields that exist, each in its own range. */
export function bag(raw: unknown, fields: Field[], full = false): Bag {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>; const out: Bag = {};
  for (const f of fields) { const v = r[f.k]; if (v === undefined || v === null || v === '') { if (full && f.d !== undefined && f.d !== '') out[f.k] = f.d as string; continue; }
    if (f.t === 'num') { const n = num(v, f.lo!, f.hi!, NaN); if (Number.isFinite(n)) out[f.k] = Math.round(n * 1000) / 1000; } else if (f.t === 'hex') { if (typeof v === 'string' && HEX.test(v)) out[f.k] = v.toUpperCase(); } else if (f.t === 'on') { if (typeof v === 'boolean') out[f.k] = v; } else if (f.t === 'pick') { if (typeof v === 'string' && Object.hasOwn(f.of!, v)) out[f.k] = v; } else if (f.t === 'asset') { if (typeof v === 'string' && ASSET.test(v)) out[f.k] = v; } else { const w = quranic(words(v, f.max!)); if (w) out[f.k] = w; } }
  return out;
}
/** The values of a part with everything that was not set filled in. */
export const full = (raw: unknown, fields: Field[]) => bag(raw, fields, true);
const filled = (o: object) => Object.keys(o).length > 0;
export function free(v: unknown): Free | undefined { if (!v || typeof v !== 'object') return undefined; const f = v as Record<string, unknown>; return { x: num(f.x, -60, 160, 50), y: num(f.y, -300, 6000, 200), w: num(f.w, 8, 2000, 200), unit: f.unit === '%' ? '%' : 'px', z: Math.round(num(f.z, 0, 99, 1)), ...(f.back === true ? { back: true } : {}), ...(f.fix === true ? { fix: true } : {}), ...(f.foot === true && f.fix === true ? { foot: true } : {}) }; }
export function anim(v: unknown): Anim | undefined {
  if (!v || typeof v !== 'object') return undefined; const a = v as Record<string, unknown>; const o: Anim = {}; if (Object.hasOwn(ANIMATED.in, String(a.in)) && a.in !== 'none') o.in = a.in as Anim['in']; if ((Object.hasOwn(ANIMATED.loop, String(a.loop)) && a.loop !== 'none') || a.loop === 'keys') o.loop = a.loop as Anim['loop'];
  const keys = Array.isArray(a.keys) ? a.keys.slice(0, 12).map((k) => { const q = (k ?? {}) as Record<string, unknown>; return { at: num(q.at, 0, 100, 0), x: num(q.x, -400, 400, 0), y: num(q.y, -400, 400, 0), s: num(q.s, 0, 400, 100), r: num(q.r, -720, 720, 0), o: num(q.o, 0, 100, 100) }; }).sort((x, y) => x.at - y.at) : []; if (keys.length > 1) o.keys = keys; else if (o.loop === 'keys') delete o.loop; if (!o.in && !o.loop) return undefined;
  return { ...o, dur: num(a.dur, 80, 20000, 600), delay: num(a.delay, 0, 20000, 0), ease: Object.hasOwn(EASES, String(a.ease)) ? String(a.ease) : 'calm', dist: num(a.dist, 0, 400, 24), amount: num(a.amount, 1, 300, 100), every: num(a.every, 400, 60000, 5000), times: Math.round(num(a.times, 0, 50, 0)), on: pick(a.on, Object.keys(TRIGGERS) as (keyof typeof TRIGGERS)[], 'open') };
}
export function layers(v: unknown): Layer[] { const ids = new Set<string>(); return (Array.isArray(v) ? v.slice(0, 16) : []).flatMap((x, i) => { const q = (x ?? {}) as Record<string, unknown>; const t = String(q.type); if (!Object.hasOwn(LAYERS, t)) return []; let id = typeof q.id === 'string' && /^[\w-]{1,40}$/.test(q.id) ? q.id : `l${i}`; while (ids.has(id)) id += 'x'; ids.add(id); const when = normaliseWhen(q.when); return [{ id, type: t, ...(q.off === true ? { off: true } : {}), ...(words(q.name, 40) ? { name: words(q.name, 40) } : {}), props: bag(q.props, [...LAYERS[t].f, ...LAYER]), ...(when ? { when } : {}) }]; }); }
/** The parts of a block that every kind shares. */
function extras(q: Record<string, unknown>, type: string): Partial<Block> {
  const o: Partial<Block> = {}; const props = PROPS[type] ? bag(q.props, PROPS[type]) : {}; if (filled(props)) o.props = props; const style = bag(q.style, STYLE); if (filled(style)) o.style = style; const a = anim(q.anim); if (a) o.anim = a; const when = normaliseWhen(q.when); if (when) o.when = when; const f = free(q.free); if (f) o.free = f;
  if (q.lock === true) o.lock = true; if (typeof q.group === 'string' && /^[\w-]{1,20}$/.test(q.group)) o.group = q.group; const label = words(q.label, 40); if (label) o.label = label;
  if (q.wide && typeof q.wide === 'object') { const w = q.wide as Record<string, unknown>; const ws = bag(w.style, STYLE), wf = free(w.free); const r = { ...(typeof w.hidden === 'boolean' ? { hidden: w.hidden } : {}), ...(filled(ws) ? { style: ws } : {}), ...(wf ? { free: wf } : {}) }; if (filled(r)) o.wide = r; } return o;
}
export function normalise(raw: unknown, notes: string[] = [], inner = false): Look {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>; const obj = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Partial<Colours>; const all = { ...BUILT_IN, ...CUSTOM }; const tinted = (v: unknown) => (typeof v === 'string' && HEX.test(v) ? { tint: v.toUpperCase() } : {}); const seen = new Set<string>(); const home: Block[] = [];
  for (const x of Array.isArray(r.home) ? r.home.slice(0, 70) : PLAIN.home) {
    const q = (x ?? {}) as Record<string, unknown>; if (typeof q.type !== 'string' || !Object.hasOwn(all, q.type)) { notes.push(`“${String(q.type).slice(0, 30)}” is not a part this app has, so it was left out`); continue; } const type = q.type as BlockType;
    if (type in BUILT_IN) { if (seen.has(type)) continue; seen.add(type); home.push({ id: type, type, ...(q.hidden === true ? { hidden: true } : {}), ...tinted(q.tint), ...extras(q, type) }); continue; }
    if (type in WIDGETS) { let wid = typeof q.id === 'string' && /^[\w-]{1,40}$/.test(q.id) ? q.id : `${type}-${home.length}`; while (seen.has(wid)) wid += 'x'; seen.add(wid); home.push({ id: wid, type, ...(q.hidden === true ? { hidden: true } : {}), ...(q.half === true ? { half: true } : {}), ...tinted(q.tint), ...extras(q, type) }); continue; }
    let id = typeof q.id === 'string' && /^[\w-]{1,40}$/.test(q.id) ? q.id : `${type}-${home.length}`; while (seen.has(id)) id += 'x'; seen.add(id);
    const title = quranic(words(q.title, 80)); const text = quranic(words(q.text, 400)); if ((q.title && !title) || (q.text && !text)) notes.push('Quran text cannot be typed into a design; use the Ayah of the day part');
    const path = typeof q.path === 'string' && q.path.length < 12000 && /^[MmLlHhVvCcSsQqTtAaZz0-9eE\s,.+-]+$/.test(q.path) ? q.path : undefined; const to = typeof q.to === 'string' && Object.hasOwn(ROUTES, q.to) ? q.to : undefined;
    home.push({ id, type, ...(q.hidden === true ? { hidden: true } : {}), ...(q.half === true ? { half: true } : {}), title, text, button: words(q.button, 40), to, ...tinted(q.tint), fill: pick(q.fill, ['card', 'accent', 'none'] as const, 'card'), align: pick(q.align, ['left', 'center'] as const, 'left'), path, size: num(q.size, 8, 360, type === 'space' ? 24 : 120), move: pick(q.move, ['none', 'fade', 'rise', 'float', 'glow', 'sway', 'turn'] as const, 'none'), ...extras(q, type) });
  }
  /* Designs made before the channel existed get it under the moon, or under the greeting. */ if (!seen.has('channel')) { seen.add('channel'); let i = home.findIndex((h) => h.type === 'moon' && !h.free && !h.hidden); if (i < 0) i = home.findIndex((h) => h.type === 'greeting' && !h.hidden); home.splice(i + 1, 0, b('channel')); }
  for (const t of Object.keys(BUILT_IN) as BlockType[]) if (!seen.has(t)) home.push({ id: t, type: t, hidden: true });
  if (!home.some((h) => h.type === 'continue' && !h.hidden)) { notes.push('Continue reading always stays on Home'); const i = home.findIndex((h) => h.type === 'continue'); delete home[i].hidden; }
  for (const h of home) if (h.type === 'continue' && h.when) { delete h.when; notes.push('Continue reading is always shown, so its conditions were taken off'); }
  const dark = obj(r.dark), light = obj(r.light); const keep = (k: 'dark' | 'light', w: Partial<Colours>) => { const c = colours(k, w, notes); return Object.fromEntries((Object.keys(c) as (keyof Colours)[]).filter((n) => c[n] !== BASE[k][n]).map((n) => [n, c[n]])); };
  const strip = (w: Partial<Colours>, k: 'dark' | 'light') => keep(k, w); const pages: Look['pages'] = {}; const rp = (r.pages && typeof r.pages === 'object' ? r.pages : {}) as Record<string, Record<string, unknown>>;
  for (const k of Object.keys(PAGES) as PageId[]) { const g = rp[k]; if (!g || typeof g !== 'object') continue; const o: NonNullable<Look['pages']>[PageId] = {}; if (Array.isArray(g.layers)) o.layers = layers(g.layers); if (typeof g.scene === 'string' && SCENES.some((x) => x.id === g.scene)) o.scene = g.scene as Scene; for (const m of ['dark', 'light'] as const) { const c = obj(g[m]); if (filled(c)) { const kept = strip({ ...obj(r[m]), ...c }, m); if (filled(kept)) o[m] = kept; } } if (filled(o)) pages[k] = o; }
  const pieces: Look['pieces'] = {}; const re = (r.pieces && typeof r.pieces === 'object' ? r.pieces : {}) as Record<string, unknown>; for (const k of Object.keys(PIECES) as PieceId[]) { const v = bag(re[k], PIECE); if ((k === 'contButton' || k === 'nav' || k === 'settings') && v.hide) { delete v.hide; notes.push(`“${PIECES[k]}” always stays, so people can find their way`); } if (filled(v)) pieces[k] = v; }
  const ls = layers(r.layers); let season: Season | undefined; if (!inner && r.season && typeof r.season === 'object') { const q = r.season as Record<string, unknown>; const themes: Record<string, Look> = {}; for (const [k, v] of Object.entries((q.themes ?? {}) as object).slice(0, 24)) if (/^[\w-]{1,40}$/.test(k)) themes[k] = normalise(v, [], true); season = { themes, rules: normaliseRules(q.rules, Object.keys(themes)), choice: q.choice === true, shift: Math.round(num(q.shift, -2, 2, 0)) }; if (!Object.keys(themes).length) season = undefined; }
  const more: Partial<Look> = { ...(r.mode === 'dark' || r.mode === 'light' ? { mode: r.mode } : {}), ...(ls.length ? { layers: ls } : {}), ...(filled(pages) ? { pages } : {}), ...(filled(pieces) ? { pieces } : {}), ...(r.type === 'plain' || r.type === 'book' ? { type: r.type } : {}), ...(r.pill === true ? { pill: true } : {}), ...(typeof r.gap === 'number' ? { gap: num(r.gap, 4, 60, 18) } : {}), ...(typeof r.shine === 'string' && HEX.test(r.shine) ? { shine: r.shine.toUpperCase() } : {}), ...(season ? { season } : {}) };
  return { ...more, v: 1, name: words(r.name, 60) ?? 'My design', glass: pick(r.glass, ['solid', 'calm', 'clear'] as const, 'clear'), scene: pick(r.scene, SCENES.map((x) => x.id), 'mix'), dark: keep('dark', dark), light: keep('light', light), round: num(r.round, 0, 32, 18), dust: pick(r.dust, ['off', 'quiet', 'full'] as const, 'quiet'), decor: pick(r.decor, ['none', 'lanterns', 'crescent', 'stars', 'arches'] as const, 'none'), arrive: pick(r.arrive, ['none', 'fade', 'rise'] as const, 'fade'), greeting: quranic(words(r.greeting, 60)) ?? '', home };
}
/** What to paste into any AI chat so it answers with a design this app understands. */
export const BRIEF = (now: Look) => `You are designing the look of a Quran app called Suhuf. Reply with ONE JSON object only, no other text and no comments.

Rules
- Keep it calm, respectful and easy to read. The Quran text itself cannot be changed and must not appear in your JSON.
- "dark" and "light" hold colours as #RRGGBB: bg, card, text, soft, accent (buttons), second (progress and things that are on). Dark backgrounds must be very dark and light ones very light, with strong contrast.
- "round" is corner roundness 0 to 32. "dust" is off, quiet or full. "decor" is none, lanterns, crescent, stars or arches. "arrive" is how parts appear: none, fade or rise.
- "glass" is how see-through cards are: solid, calm or clear. "scene" is the background: ${SCENES.map((x) => x.id).join(', ')} (mix gives every page its own picture and is the usual one, auto is the real sky at this hour, plain shows only the bg colour).
- Any part may have "tint":"#RRGGBB", its own card colour.
- "greeting" is a short line shown on Home, or "".
- "home" is the list of parts, top to bottom. Built-in parts: ${Object.entries(BUILT_IN).map(([k, v]) => `${k} (${v})`).join(', ')}. Give each as {"type":"rings"}, and add "hidden":true to hide one.
- You may add your own parts: {"type":"card","title","text","button","to","fill":"card|accent|none","half":true}, {"type":"words","title","text","align":"left|center"}, {"type":"art","path":"SVG path data in a 100 by 100 box","size":120,"move":"none|float|glow|sway|turn"}, {"type":"space","size":24}. Each needs a unique "id".
- "to" can only be one of: ${Object.keys(ROUTES).join(', ')}.

The design now:
${JSON.stringify(now, null, 1)}

What I want: `;

/** The newest thing a design uses, so older copies of the app can be recognised before publishing. */
export const needs = (l: Look): number => (l.season || l.layers?.length || l.pages || l.pieces || l.mode || l.home.some((b) => !b.hidden && (b.type in WIDGETS || b.free || b.style || b.anim || b.when || b.props)) ? 2 : 1);
/** Every picture a design uses. */
export function assetsOf(l: Look): string[] { const out = new Set<string>(); const see = (x: Look) => { for (const b of x.home) if (typeof b.props?.src === 'string') out.add(b.props.src); for (const y of [...(x.layers ?? []), ...Object.values(x.pages ?? {}).flatMap((p) => p?.layers ?? [])]) if (typeof y.props.src === 'string') out.add(y.props.src); for (const t of Object.values(x.season?.themes ?? {})) see(t); }; see(l); return [...out]; }
