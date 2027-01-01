/**
 * The two listeners, each on a thread of its own, so the page never waits for them.
 * `ears` turns the voice into sounds and follows it word by word. `judge` takes those same sounds, finds the mistakes, and may fall
 * behind without holding anything back. The large model runs once, in the first; the second only has the small one.
 */
import * as ort from 'onnxruntime-web/wasm';
import { createQueuedEngine, createAudioQueue } from '../node_modules/@tilawa/core/dist/session.js';
import { loadReferenceIndex } from '../node_modules/@tilawa/core/dist/engine/index.js';
import phrases from '../node_modules/@tilawa/core/dist/engine/phrases-v1.json';
import { MODEL_REGISTRY } from '../node_modules/@tilawa/core/dist/registry.js';
import { DEFAULTS, REFERENCE } from '../node_modules/@tilawa/core/dist/defaults.js';
import { withBase } from '../node_modules/@tilawa/core/dist/runtime/registry.js';
import { fetchModel, fetchV6Verifier } from '../node_modules/@tilawa/core/dist/runtime/models.js';
import { ortBackend } from '../node_modules/@tilawa/core/dist/runtime/ort.js';
import { cacheStorage, warmupV6Stream } from '../node_modules/@tilawa/core/dist/runtime/web.js';
import { createV6Verifier } from '../node_modules/@tilawa/core/dist/runtime/v6-verifier.js';
import { fetchReference } from '../node_modules/@tilawa/core/dist/tilawa.js';
import { indexOf, refOf } from '../src/data/quran';
import { follow } from '../src/recite/follow';
import { newTape } from '../src/recite/tape';
import { POLICY, relay, type ReciteEvent } from '../src/recite/types';

declare const SLOW: number; /** Only for measuring: makes this thread as slow as a phone's. */ const pace = <T,>(f: () => Promise<T>) => (typeof SLOW === 'undefined' || SLOW <= 1 ? f() : (async () => { const t = performance.now(); const r = await f(); const till = t + (performance.now() - t) * SLOW; while (performance.now() < till); return r; })());
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const say = (m: object, move: Transferable[] = []) => (self as unknown as Worker).postMessage(m, move); const registry = withBase(MODEL_REGISTRY, DEFAULTS.assetBase) as Any; const lite = registry.tiers[0]; const M = lite.manifest; const STEP = (M.stride10ms * 16000) / 100;
const HEADS = ['stream_phonemes', 'vad_probs', 'prosody_holds', 'signal_quality'] as const; type Heads = Record<(typeof HEADS)[number], Float32Array>;
let engine: Any = null; let role: 'ears' | 'judge' = 'ears'; let link: MessagePort | null = null; let run = 0; let loading: Promise<void> | null = null;
/** A download that goes silent is dropped after a while, so the next place can be tried. */
async function pull(u: string): Promise<Response> {
  const stop = new AbortController(); let timer = setTimeout(() => stop.abort(), 15000); const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), 15000); };
  let r: Response; try { r = await fetch(u, { signal: stop.signal }); } catch (e) { clearTimeout(timer); throw e; } if (!r.ok || !r.body) { clearTimeout(timer); return r; } const from = r.body.getReader(); alive();
  return new Response(new ReadableStream({ async pull(c) { try { const { done, value } = await from.read(); if (done) { clearTimeout(timer); c.close(); } else { alive(); c.enqueue(value); } } catch (e) { clearTimeout(timer); c.error(e); } }, cancel: (x) => { clearTimeout(timer); return from.cancel(x); } }), { status: r.status, headers: r.headers });
}
/** The models are kept in two places: with their makers, and next to the app. Either is enough, and each file is checked against its fingerprint. */
async function either<T>(places: string[], get: (base: string) => Promise<T>): Promise<T> { let last: unknown; for (const b of places) try { return await get(b); } catch (e) { last = e; } throw last; }
async function load(wasm: string) {
  const storage = cacheStorage(DEFAULTS.cacheName); ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; const own = new URL('listen/', wasm).href; const places = [DEFAULTS.assetBase, own, DEFAULTS.assetBase];
  const again = async () => { for (let n = 0; ; n++) try { const r = await pull(wasm); if (!r.ok) throw new Error(`download ${r.status}`); return await r.arrayBuffer(); } catch (e) { if (n >= 2) throw e; } }; const bin = again(); const onProgress = (n: number) => say({ t: 'bytes', n });
  const ref = either([own, DEFAULTS.assetBase], (assetBase) => fetchReference({ assetBase, registry, fetch: pull, progress: () => {} } as Any, storage as Any, REFERENCE as Any)); ref.catch(() => {});
  const got = either<Any>(places, (base) => { const registry = withBase(MODEL_REGISTRY, base) as Any; return role === 'ears' ? fetchModel({ tier: 'lite', registry, storage, fetch: pull, onProgress } as Any) : fetchV6Verifier({ verifier: registry.verifier, storage, fetch: pull, onProgress } as Any); }); const [binary, bytes] = await Promise.all([bin, got]); say({ t: 'bytes', n: (bytes as Any).bytes.length });
  ort.env.wasm.wasmBinary = binary; const raw = (await ortBackend(ort as Any, (bytes as Any).bytes, 'wasm', { executionProviders: ['wasm'] })) as Any; const back = { ...raw, run: (f: Any) => pace(() => raw.run(f)) }; let model: Any;
  if (role === 'ears') { await warmupV6Stream(back, M); model = { manifest: M, backend: { ...back, run: async (f: Any) => { const out = await back.run(f); hand(out); return out; } }, supported: lite.supported, shift10ms: M.shift10ms }; }
  // The judge is given the sounds instead of working them out. What it takes for the memory of the model is only the number of the step.
  else model = { manifest: { ...M, stateShapes: [[1]], stateDtypes: ['int64'], inputNames: [M.inputNames[0], 'k'], outputNames: [...M.outputNames.slice(0, 4), 'k'] }, backend: { name: 'handed', run: taken, release: async () => {} }, supported: lite.supported, shift10ms: M.shift10ms, verifier: createV6Verifier(registry.verifier.manifest, back), gate: registry.gate };
  engine = createQueuedEngine({ reference: loadReferenceIndex((await ref) as Any), phrases, model, requireVerifier: role === 'judge', info: {} } as Any, createAudioQueue());
}
/* ears */
let step = 0;
function hand(out: Any) { if (!link) return; const o = {} as Heads; for (const h of HEADS) o[h] = Float32Array.from(out[h].data as Float32Array); link.postMessage({ run, k: step++, o }, HEADS.map((h) => o[h].buffer)); }
/* judge */
const kept = new Map<number, Heads>(); let waiting: { k: number; go: (h: Heads | null) => void }[] = []; let closed = Infinity; let first = 0;
const quiet = (): Heads => { const s = new Float32Array(8 * M.vocabSize).fill(-20); for (let i = 0; i < 8; i++) s[i * M.vocabSize] = 0; return { stream_phonemes: s, vad_probs: new Float32Array(48).fill(-1.1), prosody_holds: new Float32Array(48), signal_quality: new Float32Array(16) }; };
async function taken(f: Any) { const n = Number(f.k.data[0]); const k = n ? n - 1 : first; const h = kept.get(k) ?? (k >= closed ? null : await new Promise<Heads | null>((go) => waiting.push({ k, go }))) ?? quiet(); const o: Any = {}; for (const x of HEADS) o[x] = { type: 'float32', data: h[x], dims: [] }; o.k = { type: 'int64', data: BigInt64Array.of(BigInt(k + 2)), dims: [1] }; return o; }
function receive(m: { run: number; k: number; o?: Heads; end?: true }) { if (m.run !== run) return; if (m.end) { closed = m.k; for (const w of waiting.splice(0)) w.go(kept.get(w.k) ?? null); return; } kept.set(m.k, m.o!); kept.delete(m.k - 300); waiting = waiting.filter((w) => (w.k === m.k ? (w.go(m.o!), false) : true)); }

let session: Any = null; let batch: ReciteEvent[] = []; const flush = () => { if (batch.length) { say({ t: 'events', run, list: batch }); batch = []; } }; const tell = (e: ReciteEvent) => { if (!batch.length) queueMicrotask(flush); batch.push(e); };
const end = async (id: number) => { const s = session; session = null; try { await s?.end(); } catch { /* ended before */ } flush(); if (role === 'ears') link?.postMessage({ run: id, k: step, end: true }); say({ t: 'ended', run: id }); s?.dispose(); };
self.onmessage = (ev: MessageEvent) => {
  const m = ev.data as Any;
  if (m.t === 'init') { role = m.role; link = m.port; if (role === 'judge' && link) link.onmessage = (x) => receive(x.data); loading = load(m.wasm).then(() => say({ t: 'ready' }), (e: Error) => say({ t: 'failed', why: e.message || String(e) })); return; }
  if (m.t === 'start') {
    session?.dispose(); run = m.run; step = 0; kept.clear(); closed = Infinity; first = 0; for (const w of waiting.splice(0)) w.go(null); batch = [];
    if (role === 'judge') session = (() => { const f = follow(engine, { span: m.span, policy: POLICY, store: newTape(), tell, grid: (STEP / 16000) * 1000, onStart: (ms) => { first = Math.round((ms * 16) / STEP); } }); return { pushAudio: (x: Float32Array) => f.push(x, 16000), end: () => f.end(), dispose: () => f.dispose() }; })();
    else { const p = { ...POLICY, pronunciation: false }; const s = m.span ? engine.startMemorization({ from: refOf(m.span[0]), to: refOf(m.span[1]) }, p) : engine.startFreeRecitation(p); relay(s, indexOf, (e) => { if (e.kind !== 'check') tell({ ...e, live: true } as ReciteEvent); }); session = s; } return;
  }
  if (m.t === 'pcm') { const s = session; if (s && m.run === run) void s.pushAudio(m.x, 16000).then(flush, (e: Error) => { if (session === s) { session = null; say({ t: 'broke', run, why: e?.message ?? '' }); } }); return; }
  if (m.t === 'end') void end(m.run); if (m.t === 'drop') { const s = session; session = null; s?.dispose(); }
};
void loading;
