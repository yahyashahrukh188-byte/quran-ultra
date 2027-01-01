import type { Tape } from './types';
const RATE = 16000; const LIMIT = 30 * 60 * RATE;
/** Keeps what was recited, in memory only, so the reciter can hear himself. At most the last half hour. */
export function newTape(): Tape & { add: (pcm: Float32Array, at: number) => void; cut: (from: number, to: number) => Float32Array<ArrayBuffer> } {
  const parts: { at: number; pcm: Int16Array }[] = []; let size = 0; let ctx: AudioContext | null = null; let now: (() => void) | null = null;
  const cut = (from: number, to: number) => { const a = Math.round((from * RATE) / 1000), b = Math.max(a, Math.round((to * RATE) / 1000)); const out = new Float32Array(b - a); for (const p of parts) { const s = Math.max(a, p.at), e = Math.min(b, p.at + p.pcm.length); for (let i = s; i < e; i++) out[i - a] = p.pcm[i - p.at] / 32768; } return out; };
  return {
    get ms() { const l = parts[parts.length - 1]; return l ? ((l.at + l.pcm.length) / RATE) * 1000 : 0; }, cut,
    add(pcm, at) { const x = new Int16Array(pcm.length); for (let i = 0; i < pcm.length; i++) x[i] = Math.max(-1, Math.min(1, pcm[i])) * 32767; parts.push({ at: Math.round((at * RATE) / 1000), pcm: x }); size += x.length; while (size > LIMIT) size -= parts.shift()!.pcm.length; },
    play(from, to, tell) {
      now?.(); const start = Math.max(0, from), end = Math.min(this.ms, to); const pcm = cut(start, end); if (!pcm.length || typeof AudioContext === 'undefined') { tell?.(null); return () => {}; }
      // Phones record quietly, so it is lifted to an ordinary level, without touching the voice itself.
      let top = 0; for (const v of pcm) top = Math.max(top, Math.abs(v)); const lift = top > 0 ? Math.min(40, 0.9 / top) : 1;
      ctx ??= new AudioContext(); const c = ctx; void c.resume(); const buf = c.createBuffer(1, pcm.length, RATE); buf.copyToChannel(pcm, 0); const src = c.createBufferSource(); src.buffer = buf; const g = c.createGain(); g.gain.value = lift; src.connect(g).connect(c.destination); const t0 = c.currentTime; src.start(); const tick = setInterval(() => tell?.(start + (c.currentTime - t0) * 1000), 120);
      let over = false; const stop = () => { if (over) return; over = true; clearInterval(tick); try { src.stop(); } catch { /* already ended */ } if (now === stop) now = null; tell?.(null); }; src.onended = stop; now = stop; return stop;
    },
  };
}
