import { SCENES, type Scene } from './sceneList';
/**
 * A look is plain data: colours, shapes, movement, decoration and the order of the Home screen. The studio writes one and
 * every app reads it. It is checked here, in both places, so a mistake can never make the app unreadable, and nothing in
 * it can reach the Quran text: ayahs have no block, no colour and no font of their own to change.
 */
export type Decor = 'none' | 'lanterns' | 'crescent' | 'stars' | 'arches';
export type Move = 'none' | 'fade' | 'rise' | 'float' | 'glow' | 'sway' | 'turn';
export interface Colours { bg: string; card: string; text: string; soft: string; accent: string; second: string }
export interface Block { id: string; type: BlockType; hidden?: boolean; half?: boolean; title?: string; text?: string; button?: string; to?: string; fill?: 'card' | 'accent' | 'none'; align?: 'left' | 'center'; path?: string; size?: number; move?: Move; /** This part's own colour. Its words change with it so they stay clear. */ tint?: string }
export type Glass = 'solid' | 'calm' | 'clear';
export interface Look { v: 1; name: string; /** How see-through cards and bars are. */ glass: Glass; /** The background behind every page. */ scene: Scene; dark: Partial<Colours>; light: Partial<Colours>; round: number; dust: 'off' | 'quiet' | 'full'; decor: Decor; arrive: 'none' | 'fade' | 'rise'; greeting: string; home: Block[] }
export const BUILT_IN = { page: 'Open Quran page', greeting: 'Greeting and name', continue: 'Continue reading', actions: 'Main buttons', prayer: 'Next prayer', rings: 'Today’s circles', khatm: 'Finish the Quran plan', ramadan: 'Ramadan times', ayah: 'Ayah of the day', bookmarks: 'Bookmarks', often: 'Often read surahs', together: 'Groups and offline', topics: 'Topics', juz: 'Jump to a juz' } as const;
export const CUSTOM = { card: 'Card with a button', words: 'Words', art: 'Drawing', space: 'Empty space' } as const;
export type BlockType = keyof typeof BUILT_IN | keyof typeof CUSTOM;
export const ROUTES: Record<string, string> = { '/read': 'Read', '/quran': 'Surah list', '/listen': 'Listen', '/hifz': 'Memorise', '/recite': 'Recite to the app', '/study': 'Ask', '/groups': 'Groups', '/downloads': 'Offline', '/worship': 'Prayer times', '/khatm': 'Finish the Quran', '/insights': 'My progress', '/saved': 'Bookmarks', '/premium': 'Premium', '/reciters': 'Reciters' };
const b = (type: BlockType, more: Partial<Block> = {}): Block => ({ id: type, type, ...more });
export const PLAIN: Look = { v: 1, name: 'Everyday', glass: 'calm', scene: 'auto', dark: {}, light: {}, round: 26, dust: 'quiet', decor: 'none', arrive: 'fade', greeting: '', home: [b('page'), b('prayer'), b('actions'), b('ayah'), b('rings'), b('khatm'), b('bookmarks'), b('greeting', { hidden: true }), b('continue', { hidden: true }), b('often', { hidden: true }), b('together', { hidden: true }), b('ramadan', { hidden: true }), b('topics', { hidden: true }), b('juz', { hidden: true })] };
export const RAMADAN: Look = { ...PLAIN, name: 'Ramadan', dark: { bg: '#07101F', card: '#101C31', text: '#F3EFE4', soft: '#B4BDCC', accent: '#E3B765', second: '#5FB9A0' }, light: { bg: '#F6F2E8', text: '#16233A', soft: '#4C5A72', accent: '#8A5F14' }, round: 22, decor: 'lanterns', arrive: 'rise', greeting: 'Ramadan Mubarak', home: [b('page'), b('ramadan'), b('actions'), b('khatm'), b('ayah'), b('rings'), b('together'), b('bookmarks'), b('greeting', { hidden: true }), b('continue', { hidden: true }), b('prayer', { hidden: true }), b('often', { hidden: true }), b('topics', { hidden: true }), b('juz', { hidden: true })] };
export const EID: Look = { ...PLAIN, name: 'Eid', dark: { bg: '#0B1512', card: '#13221D', text: '#F2EFE5', soft: '#B3C0B9', accent: '#DDBB6C' }, light: { bg: '#F7F5EC', text: '#17261F', soft: '#4D5F56', accent: '#6E5A12' }, round: 24, decor: 'crescent', arrive: 'rise', greeting: 'Eid Mubarak', home: PLAIN.home };
export const STARTERS = [PLAIN, RAMADAN, EID];

const HEX = /^#[0-9a-f]{6}$/i;
export const lum = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contrast = (x: string, y: string) => { const [a, c] = [lum(x), lum(y)].sort((p, q) => q - p); return (a + 0.05) / (c + 0.05); };
const BASE: Record<'dark' | 'light', Colours> = { dark: { bg: '#0D1B31', card: '#1A2C49', text: '#FFFDF7', soft: '#D3DBE6', accent: '#F0D08A', second: '#7FE3B8' }, light: { bg: '#F8F7F3', card: '#FFFFFF', text: '#1D1C1A', soft: '#57544C', accent: '#7F6226', second: '#1D6B4F' } };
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
export function normalise(raw: unknown, notes: string[] = []): Look {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>; const obj = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Partial<Colours>; const all = { ...BUILT_IN, ...CUSTOM }; const tinted = (v: unknown) => (typeof v === 'string' && HEX.test(v) ? { tint: v.toUpperCase() } : {}); const seen = new Set<string>(); const home: Block[] = [];
  for (const x of Array.isArray(r.home) ? r.home.slice(0, 40) : PLAIN.home) {
    const q = (x ?? {}) as Record<string, unknown>; if (typeof q.type !== 'string' || !Object.hasOwn(all, q.type)) { notes.push(`“${String(q.type).slice(0, 30)}” is not a part this app has, so it was left out`); continue; } const type = q.type as BlockType;
    if (type in BUILT_IN) { if (seen.has(type)) continue; seen.add(type); home.push({ id: type, type, ...(q.hidden === true ? { hidden: true } : {}), ...tinted(q.tint) }); continue; }
    let id = typeof q.id === 'string' && /^[\w-]{1,40}$/.test(q.id) ? q.id : `${type}-${home.length}`; while (seen.has(id)) id += 'x'; seen.add(id);
    const title = quranic(words(q.title, 80)); const text = quranic(words(q.text, 400)); if ((q.title && !title) || (q.text && !text)) notes.push('Quran text cannot be typed into a design; use the Ayah of the day part');
    const path = typeof q.path === 'string' && q.path.length < 12000 && /^[MmLlHhVvCcSsQqTtAaZz0-9eE\s,.+-]+$/.test(q.path) ? q.path : undefined; const to = typeof q.to === 'string' && Object.hasOwn(ROUTES, q.to) ? q.to : undefined;
    home.push({ id, type, ...(q.hidden === true ? { hidden: true } : {}), ...(q.half === true ? { half: true } : {}), title, text, button: words(q.button, 40), to, ...tinted(q.tint), fill: pick(q.fill, ['card', 'accent', 'none'] as const, 'card'), align: pick(q.align, ['left', 'center'] as const, 'left'), path, size: num(q.size, 8, 360, type === 'space' ? 24 : 120), move: pick(q.move, ['none', 'fade', 'rise', 'float', 'glow', 'sway', 'turn'] as const, 'none') });
  }
  for (const t of Object.keys(BUILT_IN) as BlockType[]) if (!seen.has(t)) home.push({ id: t, type: t, hidden: true });
  if (!home.some((h) => (h.type === 'continue' || h.type === 'page') && !h.hidden)) { notes.push('Continue reading always stays on Home'); const i = home.findIndex((h) => h.type === 'continue'); home[i] = b('continue'); }
  const lead = home.findIndex((h) => h.type === 'page' && !h.hidden); if (lead > 0) home.unshift(...home.splice(lead, 1));
  const dark = obj(r.dark), light = obj(r.light); const keep = (k: 'dark' | 'light', w: Partial<Colours>) => { const c = colours(k, w, notes); return Object.fromEntries((Object.keys(c) as (keyof Colours)[]).filter((n) => c[n] !== BASE[k][n]).map((n) => [n, c[n]])); };
  return { v: 1, name: words(r.name, 60) ?? 'My design', glass: pick(r.glass, ['solid', 'calm', 'clear'] as const, 'calm'), scene: pick(r.scene, SCENES.map((x) => x.id), 'auto'), dark: keep('dark', dark), light: keep('light', light), round: num(r.round, 0, 32, 26), dust: pick(r.dust, ['off', 'quiet', 'full'] as const, 'quiet'), decor: pick(r.decor, ['none', 'lanterns', 'crescent', 'stars', 'arches'] as const, 'none'), arrive: pick(r.arrive, ['none', 'fade', 'rise'] as const, 'fade'), greeting: quranic(words(r.greeting, 60)) ?? '', home };
}
/** What to paste into any AI chat so it answers with a design this app understands. */
export const BRIEF = (now: Look) => `You are designing the look of a Quran app called Suhuf. Reply with ONE JSON object only, no other text and no comments.

Rules
- Keep it calm, respectful and easy to read. The Quran text itself cannot be changed and must not appear in your JSON.
- "dark" and "light" hold colours as #RRGGBB: bg, card, text, soft, accent (buttons), second (progress and things that are on). Dark backgrounds must be very dark and light ones very light, with strong contrast.
- "round" is corner roundness 0 to 32. "dust" is off, quiet or full. "decor" is none, lanterns, crescent, stars or arches. "arrive" is how parts appear: none, fade or rise.
- "glass" is how see-through cards are: solid, calm or clear. "scene" is the background: ${SCENES.map((x) => x.id).join(', ')} (plain shows only the bg colour).
- Any part may have "tint":"#RRGGBB", its own card colour.
- "greeting" is a short line shown on Home, or "".
- "home" is the list of parts, top to bottom. Built-in parts: ${Object.entries(BUILT_IN).map(([k, v]) => `${k} (${v})`).join(', ')}. Give each as {"type":"rings"}, and add "hidden":true to hide one.
- You may add your own parts: {"type":"card","title","text","button","to","fill":"card|accent|none","half":true}, {"type":"words","title","text","align":"left|center"}, {"type":"art","path":"SVG path data in a 100 by 100 box","size":120,"move":"none|float|glow|sway|turn"}, {"type":"space","size":24}. Each needs a unique "id".
- "to" can only be one of: ${Object.keys(ROUTES).join(', ')}.

The design now:
${JSON.stringify(now, null, 1)}

What I want: `;
