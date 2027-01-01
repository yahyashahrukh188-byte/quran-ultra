import type { Tilawa } from '@tilawa/core';
import { createTilawa } from '@tilawa/core/react-native';
import { MicrophoneError, createFileStorage, listen, type Listening } from 'react-native-tilawa';
import { joined } from './follow';
import { newTape } from './tape';
import { POLICY, loudness, type ReciteEngine } from './types';

/** Our own copy of the models, for when their makers' site does not answer. */
const SPARE = 'https://yahyashahrukh188-byte.github.io/quran-ultra/listen/';
let ready: Promise<Tilawa> | null = null;
function engine(onProgress: (f: number) => void): Promise<Tilawa> {
  const storage = createFileStorage();
  const from = (assetBase?: string) => {
    const stop = new AbortController(); let timer = setTimeout(() => stop.abort(), 240000);
    return createTilawa({ storage, pathOf: storage.pathOf, telemetry: false, ...(assetBase ? { assetBase } : {}), signal: stop.signal, reference: require('@tilawa/core/assets/ref-v6-45.json'), onProgress: (p) => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), 60000); if (p.stage === 'model') onProgress(p.fraction); } } as Parameters<typeof createTilawa>[0]).finally(() => clearTimeout(timer));
  };
  return (ready ??= from().catch(() => from(SPARE)).catch((e) => { ready = null; throw e; }));
}
/** On-device recitation checking with Tilawa. Audio never leaves the phone. */
export const reciteEngine: ReciteEngine = {
  available: true,
  async ready(onProgress) { await engine(onProgress); },
  async start({ span, find, onEvent, onProgress, onLevel }) {
    const t = await engine(onProgress);
    const session = joined(t, { span, find, policy: POLICY, store: newTape(), tell: onEvent });
    let mic: Listening; try { mic = await listen(session, { onLevel: (db) => onLevel(loudness(db)) }); } catch (e) { session.dispose(); if (e instanceof MicrophoneError && e.reason === 'denied') throw new Error('The microphone is off for Suhuf. Turn it on in your phone settings to recite.'); throw e; }
    return { tape: null, stop: async () => { await mic.stop(); session.dispose(); } };
  },
};
