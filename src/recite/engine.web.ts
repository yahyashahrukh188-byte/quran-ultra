import type { Tilawa, TilawaSession } from '@tilawa/core';
import { indexOf, refOf } from '../data/quran';
import { PREVIEW } from '../data/quranCom';
import { newTape } from './tape';
import { POLICY, relay, type ReciteEngine } from './types';

interface Web { createTilawa: (o: object) => Promise<Tilawa & { listen: (s: TilawaSession, o: object) => Promise<{ stop: () => Promise<unknown> }> }>; prepareMicrophone: () => { stream: Promise<MediaStream>; release: () => void } }
/** The checker is its own file, fetched only when someone opens the recite screen. */
const file = () => new URL(`${process.env.EXPO_BASE_URL ?? ''}/recite.js`, location.href).href;
let code: Promise<Web> | null = null; let ready: ReturnType<Web['createTilawa']> | null = null; let loaded: Web | null = null;
const fetchCode = () => (code ??= (new Function('u', 'return import(u)') as (u: string) => Promise<Web>)(file()).then((m) => (loaded = m)).catch((e) => { code = null; throw e; }));
const plain = (e: unknown) => {
  const x = e as { reason?: string; message?: string }; if (x.reason === 'denied') return 'The microphone is blocked for this page. Allow it in your browser’s site settings, then try again.'; if (x.reason === 'insecure-context') return 'The microphone only works on a secure (https) address.'; if (x.reason === 'unavailable') return 'No microphone was found on this device.';
  return /fetch|network|import|load|download/i.test(x.message ?? '') ? 'The listening model could not be downloaded. Check your connection and try again.' : x.message || 'Listening could not start.';
};
const opened = (mic: ReturnType<Web['prepareMicrophone']>) => mic.stream.catch((e: Error) => { throw Object.assign(new Error(e.message), { reason: /NotAllowed|Security|Permission/.test(e.name) ? 'denied' : 'unavailable' }); });
let tell: (f: number) => void = () => {};
const model = (m: Web, onProgress: (f: number) => void) => { tell = onProgress; return (ready ??= m.createTilawa({ telemetry: false, onProgress: (p: { stage: string; fraction: number }) => { if (p.stage === 'model') tell(p.fraction); } }).catch((e) => { ready = null; throw e; })); };
/** On-device recitation checking in the browser with Tilawa, an open model. Audio never leaves the device. */
export const reciteEngine: ReciteEngine = {
  available: !PREVIEW,
  warm: () => { if (!PREVIEW) void fetchCode().catch(() => {}); },
  async ready(onProgress) {
    let mic = loaded?.prepareMicrophone();
    try { const m = await fetchCode(); mic ??= m.prepareMicrophone(); await opened(mic); await model(m, onProgress); } catch (e) { throw new Error(plain(e)); } finally { mic?.release(); }
  },
  async start({ span, pronunciation, onEvent, onProgress, onLevel }) {
    // Phones only open the microphone in answer to a touch, so ask before the model has loaded, not after.
    let mic = loaded?.prepareMicrophone();
    try {
      const m = await fetchCode(); mic ??= m.prepareMicrophone(); await opened(mic);
      const t = await model(m, onProgress);
      const policy = { ...POLICY, pronunciation }; const session = span ? t.startMemorization({ from: refOf(span[0]), to: refOf(span[1]) }, policy) : t.startFreeRecitation(policy); const tape = newTape(); session.onAudio((pcm, at) => tape.add(pcm, at)); relay(session, indexOf, onEvent);
      const live = await t.listen(session, { prepared: mic, onLevel: (db: number) => onLevel(Math.max(0, Math.min(1, (db + 58) / 42))) });
      return { tape, stop: async () => { await live.stop(); session.dispose(); } };
    } catch (e) { mic?.release(); throw new Error(plain(e)); }
  },
};
