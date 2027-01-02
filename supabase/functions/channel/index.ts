// What the owner's own YouTube channel is doing: the stream that is on now, and the newest upload. It reads only public pages, so no key is needed.
// The answer is kept for two minutes, and the last good one is given when YouTube does not answer.
import { createClient } from 'npm:@supabase/supabase-js@2';
const MINE = 'UCbBJtvkeoXAFHqzppFs-Dqg'; /** A Quran channel that is always live, to check that streams are noticed: add ?check=1. */ const ALWAYS = 'UCos52azQNBgW63_9uDJoPDA'; const YT = 'https://www.youtube.com';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
interface V { id: string; title: string; at?: string; ago?: string }
interface C { name: string; url: string; live: V | null; latest: V | null; via: string }
const text = (s: string) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/(\s*#[\p{L}\p{N}_]+)+\s*$/u, '').trim().slice(0, 200);
const page = async (u: string) => { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36', 'Accept-Language': 'en', Cookie: 'SOCS=CAI' }, signal: AbortSignal.timeout(9000) }); const t = await r.text(); if (!r.ok) throw new Error(`${r.status}`); return t; };
const say = (s: string) => { try { return JSON.parse(`"${s}"`) as string; } catch { return s; } };
/** The videos listed on one of the channel's pages, in either of the two forms YouTube uses. */
function cards(t: string) {
  const key = t.includes('"lockupViewModel":{') ? '"lockupViewModel":{' : '"videoRenderer":{'; return t.split(key).slice(1).flatMap((s) => {
    const id = s.match(/"(?:videoId|contentId)":"([\w-]{11})"/)?.[1]; const title = s.match(/"title":\{"(?:content|runs":\[\{"text|simpleText)":"((?:[^"\\]|\\.)*)"/)?.[1]; if (!id || !title) return [];
    return [{ id, title: text(say(title)), ago: s.match(/"(?:simpleText|content)":"([^"]*\bago)"/)?.[1], on: /BADGE_STYLE_LIVE|"style":"LIVE"|BADGE_STYLE_TYPE_LIVE_NOW/.test(s), soon: /BADGE_STYLE_UPCOMING|"style":"UPCOMING"|upcomingEventData/.test(s) }]; });
}
async function look(ID = MINE): Promise<C> {
  const [l, f] = await Promise.allSettled([page(`${YT}/channel/${ID}/streams`), page(`${YT}/feeds/videos.xml?channel_id=${ID}`)]); let name = "Beauty Of Qur'an", live: V | null = null, latest: V | null = null; const soon = new Set<string>(); const via: string[] = [];
  if (l.status === 'fulfilled') {
    const all = cards(l.value); for (const c of all.slice(0, 12)) { if (!live && c.on) live = { id: c.id, title: c.title }; else if (c.soon) soon.add(c.id); } via.push(`streams ${all.length} ${live ? 'live' : 'off'}`);
  } else via.push(`streams ${l.reason}`);
  if (f.status === 'fulfilled') {
    name = text(f.value.match(/<author>\s*<name>([^<]*)/)?.[1] ?? name); for (const e of f.value.split('<entry>').slice(1)) { const id = e.match(/<yt:videoId>([\w-]{11})/)?.[1]; if (!id || id === live?.id || soon.has(id)) continue; latest = { id, title: text(e.match(/<title>([^<]*)/)?.[1] ?? ''), at: e.match(/<published>([^<]*)/)?.[1] }; break; } via.push('feed');
  } else {
    via.push(`feed ${f.reason}`); const t = await page(`${YT}/channel/${ID}/videos`); const c = cards(t)[0]; if (c) latest = { id: c.id, title: c.title, ago: c.ago }; via.push('page');
  }
  return { name, url: `${YT}/channel/${ID}`, live, latest, via: via.join(', ') };
}
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=60' };
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  if (new URL(req.url).searchParams.has('check')) return new Response(JSON.stringify(await look(ALWAYS).catch((e) => ({ via: String(e) }))), { headers: H });
  const { data: old } = await db.from('channel').select('doc,at').eq('id', 1).maybeSingle(); if (old && Date.now() - Date.parse(old.at) < 120000) return new Response(JSON.stringify(old.doc), { headers: H });
  const was = old?.doc as C | undefined; let doc: C;
  try { doc = await look(); doc.latest ??= was?.latest ?? null; } catch (e) { doc = { ...(was ?? { name: "Beauty Of Qur'an", url: `${YT}/channel/${MINE}`, latest: null }), live: null, via: String(e) } as C; }
  await db.from('channel').upsert({ id: 1, doc, at: new Date().toISOString() }); return new Response(JSON.stringify(doc), { headers: H });
});
