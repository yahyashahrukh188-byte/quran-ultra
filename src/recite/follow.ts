import type { SessionPolicy, TilawaSession } from '@tilawa/core';
import { indexOf, refOf, surahOf, wordCount } from '../data/quran';
import { Finder } from './track';
import { relay, type ReciteEvent } from './types';

interface Engine { startFreeRecitation: (p?: SessionPolicy) => TilawaSession; startMemorization: (p: { from: { surah: number; ayah: number }; to: { surah: number; ayah: number } }, policy?: SessionPolicy) => TilawaSession }
interface Store { readonly ms: number; add: (pcm: Float32Array, at: number) => void; cut: (from: number, to: number) => Float32Array }
/** While the place is being looked for, letters are not judged. All of it is heard again once the place is known. */
const LOOSE: SessionPolicy = { pronunciation: false };
const RATE = 16000; const STEP = RATE / 2;
function to16(x: Float32Array, rate: number) { if (rate === RATE) return x; const n = Math.floor((x.length * RATE) / rate), out = new Float32Array(n), k = rate / RATE; for (let i = 0; i < n; i++) { const p = i * k, a = Math.floor(p); out[i] = x[a] + ((x[Math.min(x.length - 1, a + 1)] ?? 0) - x[a]) * (p - a); } return out; }

/**
 * Someone who starts anywhere is judged far more loosely by the checker than someone whose passage is known: it catches about half
 * as many mistakes. So the place is found first, and then the same recording is heard again from its start as a known passage, a few
 * times faster than it was said, and followed from there. When the reading moves elsewhere the place is looked for again.
 */
export function follow(t: Engine, o: { span?: [number, number]; policy: SessionPolicy; /** Only looks for the place. */ find?: boolean; /** A new start may only fall on these steps, in ms. */ grid?: number; /** Called with the place in the recording where a hearing starts. */ onStart?: (ms: number) => void; store: Store; tell: (e: ReciteEvent) => void }) {
  let cur: TilawaSession; let base = 0; let catching: Promise<unknown> | null = null; let total = 0; let over = false;
  let finder = new Finder(); let span: [number, number] | null = null; let out: { ms: number; key: number }[] = []; const words = new Set<number>(); /** What was said before this belongs to the passage that was left. */ let since = 0; let turned = -1e9;
  const begin = (next: [number, number] | null, from: number, /** Ayahs before the place found, in case the reading began there unnoticed. */ early = 0) => {
    if (o.grid) from = Math.floor(from / o.grid) * o.grid; o.onStart?.(from); const old = cur as TilawaSession | undefined; span = next; base = from; finder = new Finder(); out = []; words.clear();
    const s = next ? t.startMemorization({ from: refOf(next[0] - early), to: refOf(next[1]) }, o.policy) : t.startFreeRecitation({ ...o.policy, ...LOOSE }); cur = s;
    // What is said again is kept back until it has caught up, so the page does not run through it a second time.
    let held: ReciteEvent[] | null = null; const at = from;
    relay(s, indexOf, (e) => { if (cur !== s) return; const x = 'ms' in e && e.ms !== undefined ? { ...e, ms: e.ms + at } : e; if ((x.kind === 'at' || x.kind === 'check') && x.ms !== undefined && x.ms < since && (!next || x.ayah < next[0] || x.ayah > next[1])) return; if (held) held.push(x); else { o.tell(x); watch(x); } });
    const pcm = total / (RATE / 1000) > from ? o.store.cut(from, (total * 1000) / RATE) : null;
    if (pcm?.length) {
      held = []; let last: Promise<unknown> = Promise.resolve(); for (let i = 0; i < pcm.length; i += STEP) { last = s.pushAudio(pcm.subarray(i, i + STEP), RATE); last.catch(() => {}); }
      const flush = () => { if (cur !== s || !held) return; const all = held; held = null;
        if (next) {
          // A slip in the opening ayah can hide it at first. It counts as the start only if its words were really heard this time.
          const first = next[0] - 1; const n = early ? new Set(all.filter((e) => e.kind === 'at' && e.ayah === first).map((e) => (e as { word: number }).word)).size : 0;
          if (n >= Math.min(2, Math.ceil(wordCount(Math.max(0, first)) / 3))) next[0] = n ? first : next[0]; span = next; o.tell({ kind: 'known', from: next[0], to: next[1] });
        } for (const e of all) { o.tell(e); if (cur === s) watch(e); } };
      const job: Promise<unknown> = last.then(flush, () => { flush(); }).finally(() => { if (catching === job) catching = null; }); catching = job;
    }
    // Put away after this call, because it may be the one speaking.
    if (old) queueMicrotask(() => old.dispose());
  };
  const watch = (e: ReciteEvent) => {
    if (o.span || o.find || over) return;
    const now = (total * 1000) / RATE;
    if (!span) {
      finder.on(e); const f = finder.track; if (!f || e.kind !== 'at') return; if (e.ayah >= f.from && e.ayah <= f.to) words.add(e.ayah * 1000 + e.word); if (words.size < 3) return;
      const s = surahOf(f.from); begin([f.from, s.first + s.count - 1], Math.max(base, now - 60000), f.from > s.first ? 1 : 0); return;
    }
    if (e.kind !== 'at') return; if (e.ayah >= span[0] && e.ayah <= span[1]) { out = []; return; }
    const key = e.ayah * 1000 + e.word; if (e.ayah === 0 && span[0] !== 0) return; if (!out.some((x) => x.key === key)) out.push({ ms: e.ms ?? now, key });
    // Never turned twice on the same few seconds, so two likely places cannot trade back and forth.
    if (out.length >= 3 && now - turned > 2000) { turned = now; since = out[0].ms - 1; begin(null, Math.max(0, out[0].ms - 1500)); }
  };
  begin(o.span ?? null, 0);
  return {
    async push(samples: Float32Array, rate: number) { const x = to16(samples, rate); o.store.add(x, (total * 1000) / RATE); total += x.length; const s = cur; try { return await s.pushAudio(x, RATE); } catch (e) { if (cur !== s) return []; throw e; } },
    async end() { if (catching) await catching; const s = cur; over = true; const r = await s.end(); return r; },
    dispose() { over = true; cur.dispose(); },
  };
}
/** Makes a session that a microphone can be joined to, and sends what it hears through `follow`. */
export function joined(t: Engine, o: Parameters<typeof follow>[1]) {
  const outer = t.startFreeRecitation(o.policy); const f = follow(t, o); const close = outer.dispose.bind(outer);
  outer.pushAudio = (x, rate) => f.push(x, rate); outer.end = () => f.end(); outer.dispose = () => { f.dispose(); close(); }; return outer;
}
