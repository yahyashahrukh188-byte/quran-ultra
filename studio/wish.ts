import { THEMES_READY } from '../src/design/themes';
import { BUILT_IN, CUSTOM, PLAIN, suit, type Block, type BlockType, type Colours, type Decor, type Glass, type Look } from '../src/design/look';
import { SCENES, type Scene } from '../src/design/sceneList';

/** Understands everyday requests at once, without asking an AI. Whatever it does not understand is left for the AI. */
const HUES: [RegExp, string][] = [
  [/\b(gold(en)?|ذهبي)\b/, '#C8AA70'], [/\b(emerald)\b/, '#1F9D74'], [/\b(mint)\b/, '#8FE0C0'], [/\b(teal)\b/, '#1F8A8A'], [/\b(turquoise|aqua|cyan)\b/, '#3CC4C4'], [/\b(navy)\b/, '#14284F'], [/\b(indigo)\b/, '#3D3A9E'], [/\b(sky ?blue|baby blue)\b/, '#7CC0F0'], [/\b(royal blue)\b/, '#2F55D4'],
  [/\b(violet|purple|lilac|lavender)\b|بنفسجي/, '#8A63D2'], [/\b(magenta|fuchsia)\b/, '#D0459B'], [/\b(pink|rose)\b|وردي/, '#E88BA8'], [/\b(maroon|burgundy|wine)\b/, '#7A1F33'], [/\b(coral|salmon)\b/, '#FF7F6B'], [/\b(red|crimson)\b|أحمر/, '#D23B3B'], [/\b(orange|amber)\b|برتقالي/, '#EF9234'], [/\b(yellow)\b|أصفر/, '#F2CC4B'],
  [/\b(olive)\b/, '#7F8A3C'], [/\b(green)\b|أخضر/, '#3A9D5D'], [/\b(blue)\b|أزرق/, '#3B7DE0'], [/\b(brown|coffee|chocolate)\b|بني/, '#7A5233'], [/\b(beige|cream|sand|ivory)\b/, '#EADFC8'], [/\b(silver)\b|فضي/, '#C9D0D8'], [/\b(gr[ae]y)\b|رمادي/, '#8A8F96'], [/\b(white)\b|أبيض/, '#FFFFFF'], [/\b(black)\b|أسود/, '#050506'],
];
const mix = (h: string, to: number, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
/** A colour from a code or a name, with words such as dark, deep, light and pale. */
export function hue(t: string): string | null {
  const x = t.match(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i); if (x) return (x[1].length === 3 ? `#${[...x[1]].map((c) => c + c).join('')}` : x[0]).toUpperCase();
  const f = HUES.find(([r]) => r.test(t)); if (!f) return null; return /\b(very dark|darkest)\b/.test(t) ? mix(f[1], 0, 0.68) : /\b(dark(er)?|deep(er)?)\b/.test(t) ? mix(f[1], 0, 0.45) : /\b(light(er)?|pale|soft(er)?|pastel)\b/.test(t) ? mix(f[1], 255, 0.45) : f[1];
}
const PARTS: [RegExp, BlockType][] = [
  [/\b(my channel|channel|youtube|live stream|stream)\b/, 'channel'], [/\b(for you|suggestions?|recommendations?)\b/, 'foryou'], [/\b(greeting|salam|my name|the name)\b/, 'greeting'], [/\b(continue( reading)?|start reading|last read)\b/, 'continue'], [/\b(main buttons?|four buttons?|shortcuts?|actions?|listen (and|&) recite)\b/, 'actions'], [/\b(ramadan times|iftar|suhoo?r)\b/, 'ramadan'], [/\b(next prayer|prayers?( times?| card)?|salah|adhan)\b/, 'prayer'], [/\b(circles?|rings?|goals?|today'?s circles)\b/, 'rings'],
  [/\b(finish( the)? quran|khatm(ah)?|quran plan)\b/, 'khatm'], [/\b(ayah( of the day)?|verse( of the day)?|daily ayah)\b/, 'ayah'], [/\b(bookmarks?)\b/, 'bookmarks'], [/\b(often read|frequent(ly read)?|popular surahs?)\b/, 'often'], [/\b(groups?|offline)\b/, 'together'], [/\b(topics?)\b/, 'topics'], [/\b(juz)\b/, 'juz'],
];
function part(t: string, look: Look): Block | null { const own = look.home.find((b) => b.type in CUSTOM && b.title && t.includes(b.title.toLowerCase())); if (own) return own; const f = PARTS.map(([r, k]) => [t.search(r), k] as const).filter(([n]) => n >= 0).sort((x, y) => x[0] - y[0])[0]; return f ? look.home.find((b) => b.type === f[1]) ?? null : null; }
export const nameOf = (b: Block) => (b.type in BUILT_IN ? BUILT_IN[b.type as keyof typeof BUILT_IN] : b.title || CUSTOM[b.type as keyof typeof CUSTOM]);
/** Changes colours for both dark and light, each shifted so it can be read. */
export function recolour(look: Look, want: Partial<Colours>) { look.dark = suit('dark', { ...look.dark, ...want }); look.light = suit('light', { ...look.light, ...want }); if (want.bg) { look.scene = 'plain'; if (look.layers) delete look.layers; } }
const AREAS: [RegExp, keyof Colours, string][] = [[/\b(background|backdrop|bg)\b/, 'bg', 'background'], [/\b(cards?|boxes|box|panels?)\b/, 'card', 'cards'], [/\b(small (words|text|writing)|subtitles?)\b/, 'soft', 'small words'], [/\b(words|text|writing|letters|font)\b/, 'text', 'words'], [/\b(second(ary)?( colou?r)?|progress|toggles?)\b/, 'second', 'second colour'], [/\b(buttons?|highlights?|icons?|accent|main colou?r)\b/, 'accent', 'buttons and highlights']];

/** Another design in place of this one. The calendar stays as it was. */
function wear(look: Look, by: Look) { const season = look.season; for (const k of Object.keys(look)) delete (look as unknown as Record<string, unknown>)[k]; Object.assign(look, JSON.parse(JSON.stringify(by)), season ? { season } : {}); }
/** Does one clause of a request to the design. Returns what it did, or null when it is not sure. */
function one(t: string, look: Look, chosen?: string | null): string | null {
  const l = ` ${t.toLowerCase().trim()} `; let m: RegExpMatchArray | null;
  if (/\b(start over|reset( everything| it| the design)?|everyday design|original design|default)\b/.test(l)) { wear(look, PLAIN); return 'went back to the everyday design'; }
  if (/\b(ramadan|eid)\b/.test(l) && !/\btimes?\b|iftar/.test(l) && /\b(design|look|theme|style|like|make|for)\b/.test(l)) { const r = /ramadan/.test(l) ? THEMES_READY.lunar.look : THEMES_READY.eid.look; wear(look, r); return `used the ${r.name} design`; }
  // A mood is not a setting. It deserves whole choices, so the AI makes them.
  if (/\b(feel(s|ing)?|mood|vibe|elegant|cos?y|luxur\w*|royal(?! blue)|beautiful|modern|classic|calm(?!er)(?!.*glass)|laylat|al-?qadr|hajj|umrah|arafah?|muharram|inspired)\b/.test(l)) return null;
  if (/\b(glass|glassy|see.?through|transparent|frosted)\b/.test(l)) { const g: Glass = /\b(no|without|remove|off|solid|zero|stop)\b/.test(l) ? 'solid' : /\b(less|too|calm|reduce|lower|soft(er)?)\b/.test(l) ? (look.glass === 'clear' ? 'calm' : 'solid') : 'clear'; look.glass = g; return g === 'solid' ? 'made the cards solid' : g === 'calm' ? 'made the glass calmer' : 'made the glass clearer'; }
  if (/\b(corners?|round(er|ed)?|square(r)?|sharp(er)?)\b/.test(l) && !hue(l)) { look.round = /\b(square|sharp)\b/.test(l) && !/er\b/.test(l) ? 2 : /\b(squarer|sharper|less)\b/.test(l) ? Math.max(0, look.round - 8) : Math.min(32, Math.max(look.round + 8, 24)); return look.round < 10 ? 'made the corners sharper' : 'made the corners rounder'; }
  if ((m = l.match(/\b(lanterns?|crescent|moon|stars?|arches)\b/)) && !/\bbackground\b/.test(l)) { const k: Decor = /lantern/.test(m[1]) ? 'lanterns' : /crescent|moon/.test(m[1]) ? 'crescent' : /star/.test(m[1]) ? 'stars' : 'arches'; const off = /\b(no|remove|without|hide|delete|take away)\b/.test(l); look.decor = off ? 'none' : k; return off ? 'took the decoration away' : `added ${k === 'crescent' ? 'a crescent' : k}`; }
  if (/\b(decorations?)\b/.test(l) && /\b(no|remove|without|hide)\b/.test(l)) { look.decor = 'none'; return 'took the decoration away'; }
  const p = part(l, look) ?? (chosen && /\b(it|this|that|this one|the selected)\b/.test(l) ? look.home.find((b) => b.id === chosen) ?? null : null); const c = hue(l); const area = AREAS.find(([r]) => r.test(l));
  const scene: Scene | undefined = /\b(live|real|realistic) sky\b/.test(l) ? 'auto' : /\b(a mix|mixed|usual) (of )?(background|picture)?s?\b/.test(l) ? 'mix' : /\b(mosque|night)\b/.test(l) ? 'night' : /\b(desert|dunes?)\b/.test(l) ? 'desert' : /\b(aurora|northern lights|emerald sky)\b/.test(l) ? 'aurora' : /\b(water|sea|ocean|waves?)\b/.test(l) ? 'water' : /\bmarble\b/.test(l) ? 'marble' : /\bplain\b/.test(l) ? 'plain' : undefined;
  if (scene && !p && (area?.[1] === 'bg' || /\b(scene|picture|wallpaper|behind)\b/.test(l) || l.trim().split(/\s+/).length <= 3)) { look.scene = scene; delete look.layers; return `set the ${scene === 'auto' ? 'live sky' : SCENES.find((x) => x.id === scene)!.name.toLowerCase()} background`; }
  if (p && /\b(hide|remove|delete|get rid of|take (away|out)|don'?t show)\b/.test(l)) { if (p.type === 'continue') return null; if (p.type in CUSTOM) look.home = look.home.filter((x) => x !== p); else p.hidden = true; return `removed ${nameOf(p)}`; }
  if (p && /\b(move|put|bring|place|drag)\b/.test(l)) {
    const rest = l.replace(PARTS.find(([, k]) => k === p.type)?.[0] ?? '', ' '); const near = /\b(above|before|below|under|after|over)\b/.test(rest) ? part(rest.slice(rest.search(/\b(above|before|below|under|after|over)\b/)), look) : null; const a = look.home.indexOf(p); look.home.splice(a, 1); delete p.hidden; const vis = look.home.filter((x) => !x.hidden);
    let at: number; if (near && near !== p) at = look.home.indexOf(near) + (/\b(above|before|over)\b/.test(rest) ? 0 : 1); else if (/\b(top|first|start|beginning)\b/.test(rest)) at = look.home[0]?.type === 'greeting' ? 1 : 0; else if (/\b(bottom|last|end)\b/.test(rest)) at = look.home.indexOf(vis[vis.length - 1]) + 1; else if (/\bup\b/.test(rest)) at = Math.max(0, a - 1); else if (/\bdown\b/.test(rest)) at = Math.min(look.home.length, a + 1); else { look.home.splice(a, 0, p); return null; }
    look.home.splice(at, 0, p); return `moved ${nameOf(p)}`;
  }
  if (p && !c && /\b(show|add|bring back|include|unhide)\b/.test(l)) { delete p.hidden; return `showed ${nameOf(p)}`; }
  if ((m = t.match(/\badd (?:a |an |some )?(card|box|words?|text|message|title)\b\s*(?:that says|saying|with(?: the)?(?: words| text)?|:)?\s*["“']?(.*?)["”']?\s*$/i))) { const card = /card|box|message/i.test(m[1]); look.home.splice(1, 0, { id: `${card ? 'card' : 'words'}-${Date.now().toString(36)}`, type: card ? 'card' : 'words', title: m[2] || (card ? 'New card' : 'New words'), fill: 'card', align: 'left', size: 120, move: 'none' }); return `added ${card ? 'a card' : 'words'}`; }
  if ((m = t.match(/\bgreeting\b.*?(?:to|say|says|:)\s*["“']?(.+?)["”']?\s*$/i)) && !c) { look.greeting = m[1].slice(0, 60); return 'changed the line under the greeting'; }
  if (c) {
    if (p && !/\bbuttons?\b/.test(l.replace(/main buttons?/, ''))) { p.tint = c; delete p.hidden; return `coloured ${nameOf(p)}`; }
    if (area) { recolour(look, { [area[1]]: c }); return `changed the ${area[2]}`; }
    if (/\b(everything|whole|all|app|it|design|theme|this|colou?r)\b/.test(l) || l.trim().split(/\s+/).length <= 3) { const deep = /\b(black|white)\b/.test(l); if (deep) recolour(look, { bg: c }); else recolour(look, { accent: c, second: c, bg: mix(c, 0, 0.9), card: mix(c, 0, 0.8) }); if (!deep) { look.light = suit('light', { ...look.light, bg: mix(c, 255, 0.93), card: '#FFFFFF' }); } return deep ? 'changed the background' : 'coloured the whole app'; }
  }
  return null;
}
/** Splits a request into its clauses and does each one. `left` holds what was not understood. */
export function wish(text: string, now: Look, chosen?: string | null): { look: Look; did: string[]; left: string[] } {
  const look = JSON.parse(JSON.stringify(now)) as Look; const did: string[] = []; const left: string[] = [];
  const saying = /\b(saying|that says|says?|say)\b/i.test(text); const parts = (saying ? [text] : text.split(/\s*(?:[,;\n]|\.\s|\bthen\b|\band also\b|\balso\b|\band (?=(?:make|move|put|hide|remove|add|show|change|turn|set|give|use|the|bring|delete|less|more|round|no)\b))\s*/i)).map((x) => x?.trim()).filter(Boolean);
  for (const p of parts) { const r = one(p, look, chosen); if (r) did.push(r); else left.push(p); } return { look, did, left };
}
