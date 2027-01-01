import { PREVIEW } from '../data/quranCom';
import { newTape } from './tape';
import { loudness, type ReciteEngine, type ReciteEvent, type ReciteOptions, type Tape } from './types';

/** On-device recitation checking in the browser with Tilawa, an open model. Audio never leaves the device. The listening itself is in web/recite.worker.ts. */
const file = (name: string) => new URL(`${process.env.EXPO_BASE_URL ?? ''}/${name}`, location.href).href; const V = process.env.EXPO_PUBLIC_BUILD ?? '0'; const RATE = 16000; const SIZE = 25730001 + 13692713;
const plain = (e: unknown) => {
  const x = e as { reason?: string; message?: string }; if (x.reason === 'denied') return 'The microphone is blocked for this page. Allow it in your browser’s site settings, then try again.'; if (x.reason === 'insecure') return 'The microphone only works on a secure (https) address.'; if (x.reason === 'unavailable') return 'No microphone was found on this device.';
  return /fetch|network|import|load|download/i.test(x.message ?? '') ? 'The listening model could not be downloaded. Check your connection and try again.' : x.message || 'Listening could not start.';
};
const why = (message: string, reason?: string) => Object.assign(new Error(message), { reason });

/* The two listeners */
interface Pair { ears: Worker; judge: Worker; ready: Promise<void>; on: ((from: 'ears' | 'judge', m: { t: string; run?: number; list?: ReciteEvent[]; why?: string }) => void) | null }
let pair: Pair | null = null; let progress: (f: number) => void = () => {}; let runs = 0;
function listeners(): Pair {
  if (pair) return pair; const ears = new Worker(file(`recite-worker.js?v=${V}`), { type: 'module' }), judge = new Worker(file(`recite-worker.js?v=${V}`), { type: 'module' }); const { port1, port2 } = new MessageChannel(); const got = { ears: 0, judge: 0 };
  const one = (w: Worker, role: 'ears' | 'judge', port: MessagePort) => new Promise<void>((ok, no) => {
    w.onmessage = (e) => { const m = e.data as { t: string; n?: number; why?: string }; if (m.t === 'ready') ok(); else if (m.t === 'failed') no(new Error(m.why)); else if (m.t === 'bytes') { got[role] = Math.max(got[role], m.n!); progress(Math.min(1, (got.ears + got.judge) / SIZE)); } else p.on?.(role, m); };
    w.onerror = (e) => { e.preventDefault(); const t = e.message || 'The listener could not load.'; no(new Error(t)); p.on?.(role, { t: 'broke', why: t }); if (pair === p) { pair = null; ears.terminate(); judge.terminate(); } }; w.postMessage({ t: 'init', role, port, wasm: file(`ort.wasm?v=${process.env.EXPO_PUBLIC_ORT ?? '0'}`) }, [port]);
  });
  const p: Pair = { ears, judge, ready: Promise.resolve(), on: null }; pair = p; p.ready = Promise.all([one(ears, 'ears', port1), one(judge, 'judge', port2)]).then(() => {}, (e) => { if (pair === p) pair = null; ears.terminate(); judge.terminate(); throw e; }); p.ready.catch(() => {}); return p;
}

/* The microphone. Phones only open it in answer to a touch, so it is asked for before anything is loaded. */
const TAP = `registerProcessor("tap", class extends AudioWorkletProcessor { constructor() { super(); this.l = Math.round(sampleRate / 25); this.b = new Float32Array(this.l); this.n = 0; } process(i) { const c = i[0] && i[0][0]; if (c) for (let k = 0; k < c.length; k++) { this.b[this.n++] = c[k]; if (this.n === this.l) { const d = this.b; this.b = new Float32Array(this.l); this.n = 0; this.port.postMessage(d, [d.buffer]); } } return true; } });`;
interface Mic { ctx: AudioContext; stream: Promise<MediaStream>; release: () => void }
function open(): Mic {
  if (!navigator.mediaDevices?.getUserMedia) throw why('No microphone', globalThis.isSecureContext === false ? 'insecure' : 'unavailable'); const ctx = new AudioContext(); void ctx.resume().catch(() => {});
  const stream = navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).catch((e: Error) => { throw why(e.message, /NotAllowed|Security|Permission/.test(e.name) ? 'denied' : 'unavailable'); }); stream.catch(() => {});
  let done = false; return { ctx, stream, release() { if (done) return; done = true; void stream.then((s) => s.getTracks().forEach((t) => t.stop()), () => {}); void ctx.close().catch(() => {}); } };
}
/** To 16 kHz, averaging over each step so that nothing above it folds back into the voice. */
function shrink(rate: number) {
  if (rate === RATE) return (x: Float32Array) => x; const k = rate / RATE; const half = Math.max(8, Math.ceil(k * 12)); const cut = Math.min(1, 1 / k) * 0.95; let old = new Float32Array(half * 2); let pos = half; const TABLE = 64; const taps: Float32Array[] = [];
  for (let f = 0; f <= TABLE; f++) { const t = new Float32Array(half * 2); let sum = 0; for (let i = 0; i < half * 2; i++) { const d = i - half + 1 - f / TABLE; const w = Math.abs(d) >= half ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * d) / half); const s = d === 0 ? cut : Math.sin(Math.PI * d * cut) / (Math.PI * d); t[i] = s * w; sum += t[i]; } for (let i = 0; i < t.length; i++) t[i] /= sum; taps.push(t); }
  return (x: Float32Array) => { const all = new Float32Array(old.length + x.length); all.set(old); all.set(x, old.length); const out = new Float32Array(Math.max(0, Math.ceil((all.length - half - pos) / k) + 2)); let n = 0; while (pos + half < all.length) { const a = Math.floor(pos); const t = taps[Math.round((pos - a) * TABLE)]; let v = 0; const s = a - half + 1; for (let i = 0; i < t.length; i++) v += t[i] * all[s + i]; out[n++] = v; pos += k; } const keep = Math.max(0, Math.floor(pos) - half); old = all.slice(keep); pos -= keep; return out.subarray(0, n); };
}
const cached = async () => { try { const c = await caches.open('tilawa-models-v6'); return (await c.keys()).length >= 2; } catch { return false; } };

export const reciteEngine: ReciteEngine = {
  available: !PREVIEW,
  // Someone who has recited before has the model on his device. It is made ready as the page opens, so listening starts with the touch.
  warm: () => { if (!PREVIEW) void cached().then((y) => { if (y) listeners(); }); },
  async ready(onProgress) { let mic: Mic | null = null; try { progress = onProgress; mic = open(); await mic.stream; await listeners().ready; } catch (e) { throw new Error(plain(e)); } finally { mic?.release(); } },
  async start({ span, find, onEvent, onProgress, onLevel, onFail }: ReciteOptions) {
    let mic: Mic | null = null;
    try {
      progress = onProgress; mic = open(); const stream = await mic.stream; const p = listeners(); await p.ready; const { ctx } = mic; if (ctx.state !== 'running') await ctx.resume().catch(() => {});
      const url = URL.createObjectURL(new Blob([TAP], { type: 'application/javascript' })); try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
      const run = ++runs; const tape: Tape & { add: (x: Float32Array, at: number) => void } = newTape(); const ends: Record<string, () => void> = {}; const over = (w: 'ears' | 'judge') => new Promise<void>((r) => { ends[w] = r; }); const both = [over('ears'), ...(find ? [] : [over('judge')])]; let closing = false;
      p.on = (from, m) => { if (m.t === 'broke') { ends.ears?.(); ends.judge?.(); if (!closing) onFail?.('Listening stopped by itself. Start again.'); return; } if (m.run !== run) return; if (m.t === 'events') for (const e of m.list!) onEvent(e); if (m.t === 'ended') ends[from]?.(); };
      p.ears.postMessage({ t: 'start', run, span }); if (!find) p.judge.postMessage({ t: 'start', run, span });
      const src = ctx.createMediaStreamSource(stream), tap = new AudioWorkletNode(ctx, 'tap'), mute = ctx.createGain(); mute.gain.value = 0; src.connect(tap); tap.connect(mute).connect(ctx.destination); const small = shrink(ctx.sampleRate); let n = 0;
      const take = (raw: Float32Array) => { let q = 0; for (const v of raw) q += v * v; onLevel(loudness(10 * Math.log10(q / raw.length + 1e-12))); const x = small(raw); if (!x.length) return; tape.add(x, (n * 1000) / RATE); n += x.length; if (!find) { const y = x.slice(); p.judge.postMessage({ t: 'pcm', run, x: y }, [y.buffer]); } const z = x.slice(); p.ears.postMessage({ t: 'pcm', run, x: z }, [z.buffer]); }; tap.port.onmessage = (e) => { if (!closing) take(e.data as Float32Array); };
      const held = mic; return { tape, stop: async () => { if (closing) return; closing = true; tap.port.onmessage = null; held.release(); p.ears.postMessage({ t: 'end', run }); if (!find) p.judge.postMessage({ t: 'end', run }); await Promise.race([Promise.all(both), new Promise((r) => setTimeout(r, 20000))]); if (p.on) p.on = null; } };
    } catch (e) { mic?.release(); throw new Error(plain(e)); }
  },
};
