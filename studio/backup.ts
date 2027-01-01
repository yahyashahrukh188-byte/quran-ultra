import { db } from './store';
import { btn, h, h3, p, row, sure, toast, when, wrong } from './ui';
import { normalise } from '../src/design/look';
/** One file with everything the owner has made: designs, parts, palettes, the draft, published versions, prices and pictures. Nothing about any reader is in it. */
interface Kit { id: string; kind: string; name: string; doc: unknown }
interface File1 { suhuf: 1; at: string; looks: { id: string; name: string; doc: unknown }[]; kit: Kit[]; versions: unknown[]; waiting: unknown[]; plan: unknown; copies: unknown[]; pictures: Record<string, string> }
const all = async <T>(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> => { const { data, error } = await q; if (error) throw error; return (data ?? []) as T[]; };
const text = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(new Error('A picture could not be read.')); r.readAsDataURL(b); });
async function pack(tell: (t: string) => void): Promise<File1> {
  tell('Collecting your designs…');
  const [looks, kit, versions, waiting, plan, copies] = await Promise.all([all<File1['looks'][0]>(db.from('looks').select('id,name,doc,updated_at')), all<Kit>(db.from('studio_kit').select('id,kind,name,doc,updated_at')), all(db.from('live_history').select('version,name,doc,until,at,engine')), all(db.from('scheduled').select('name,doc,until,run_at,engine,state')), all(db.from('premium_plan').select('locked,monthly,yearly,note')), all(db.from('deployments').select('host,label,url'))]);
  const pictures: Record<string, string> = {}; const names = (await all<{ id: string | null; name: string }>(db.storage.from('studio').list('', { limit: 1000 }))).filter((f) => f.id).map((f) => f.name);
  for (const [i, n] of names.entries()) { tell(`Copying picture ${i + 1} of ${names.length}…`); const { data, error } = await db.storage.from('studio').download(n); if (error) throw error; pictures[n] = await text(data); }
  return { suhuf: 1, at: new Date().toISOString(), looks, kit, versions, waiting, plan: plan[0] ?? null, copies, pictures };
}
/** Adds what is missing. What is already in the studio is never changed, and nothing is published. */
async function unpack(f: File1, tell: (t: string) => void): Promise<string> {
  const ID = /^[0-9a-f-]{36}$/; const looks = f.looks.filter((l) => ID.test(l.id)).map((l) => ({ id: l.id, name: String(l.name).slice(0, 60), doc: normalise(l.doc) })); const kit = f.kit.filter((k) => ID.test(k.id) && ['part', 'palette', 'background'].includes(k.kind)).map((k) => ({ id: k.id, kind: k.kind, name: String(k.name).slice(0, 60), doc: k.doc }));
  const have = new Set((await all<{ name: string }>(db.storage.from('studio').list('', { limit: 1000 }))).map((x) => x.name)); let pics = 0;
  const need = Object.entries(f.pictures ?? {}).filter(([n, d]) => !have.has(n) && /^[a-z0-9-]+\.(webp|png|gif|mp4|webm)$/.test(n) && /^data:(image\/(webp|png|gif)|video\/(mp4|webm));base64,/.test(d));
  for (const [n, d] of need) { tell(`Bringing back picture ${++pics} of ${need.length}…`); const b = await (await fetch(d)).blob(); const { error } = await db.storage.from('studio').upload(n, b, { contentType: b.type, cacheControl: '31536000' }); if (error) throw error; }
  const a = await all(db.from('looks').upsert(looks, { onConflict: 'id', ignoreDuplicates: true }).select('id')); const b = await all(db.from('studio_kit').upsert(kit, { onConflict: 'id', ignoreDuplicates: true }).select('id'));
  return a.length + b.length + pics ? `Brought back ${a.length} designs, ${b.length} saved parts and ${pics} pictures.` : 'Everything in this file is already here.';
}
export function backup(): Node[] {
  const out = h('p', { class: 'said', role: 'status' }); const tell = (t: string) => { out.textContent = t; }; const nights = p('Checking…');
  void db.rpc('last_copy').then(({ data, error }) => { const d = data as { at: string | null; nights: number } | null; nights.textContent = error || !d?.at ? 'The last nightly copy could not be checked.' : `Last copy: ${when(d.at)}. ${d.nights} ${d.nights === 1 ? 'night is' : 'nights are'} kept.`; });
  const get = btn('Download my backup', () => { get.disabled = true; pack(tell).then((f) => { const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(f)], { type: 'application/json' })), download: `suhuf-backup-${f.at.slice(0, 10)}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); tell(`Saved ${f.looks.length} designs, ${f.versions.length} published versions and ${Object.keys(f.pictures).length} pictures. Keep the file somewhere safe, such as iCloud or Google Drive.`); }).catch((e) => { tell(''); wrong(e); }).finally(() => { get.disabled = false; }); }, 'key');
  const pick = h('input', { type: 'file', accept: '.json,application/json', hidden: true }); pick.addEventListener('change', () => { const f = pick.files?.[0]; pick.value = ''; if (!f) return; void f.text().then((t) => { const d = JSON.parse(t) as File1; if (d.suhuf !== 1 || !Array.isArray(d.looks) || !Array.isArray(d.kit)) throw new Error(); sure('Bring back this backup?', `It was made on ${new Date(d.at).toLocaleDateString()}. Anything missing is added. Nothing you have now is changed, and nothing is published.`, 'Bring back', () => void unpack(d, tell).then((m) => { tell(m); toast('Done'); }).catch((e) => { tell(''); wrong(e); })); }).catch(() => wrong(new Error('This is not a Suhuf backup file.'))); });
  return [h3('On your device'), p('One file with all your designs, saved parts, published versions, prices and pictures. Nothing about your readers is in it.'), row(get, btn('Bring back from a file', () => pick.click())), pick, out, h3('Every night'), p('The whole database is copied by itself each night and kept for two weeks, in case something is deleted by mistake.'), nights];
}
