import type { Tilawa } from '@tilawa/core';
import { createTilawa } from '@tilawa/core/react-native';
import { MicrophoneError, createFileStorage, listen, type Listening } from 'react-native-tilawa';
import { indexOf } from '../data/quran';
import type { ReciteEngine, ReciteEvent } from './types';

let ready: Promise<Tilawa> | null = null;
function engine(onProgress: (f: number) => void): Promise<Tilawa> {
  const storage = createFileStorage();
  return (ready ??= createTilawa({ storage, pathOf: storage.pathOf, telemetry: false, reference: require('@tilawa/core/assets/ref-v6-45.json'), onProgress: (p) => { if (p.stage === 'model') onProgress(p.fraction); } } as Parameters<typeof createTilawa>[0]).catch((e) => { ready = null; throw e; }));
}
/** On-device recitation checking with Tilawa. Audio never leaves the phone. */
export const reciteEngine: ReciteEngine = {
  available: true,
  async start({ surah, from, to, pronunciation, onEvent, onProgress, onLevel }) {
    const t = await engine(onProgress);
    const session = t.startMemorization({ surah, fromAyah: from, toAyah: to }, { confirm: { after: 'next-word' }, pronunciation });
    const pos = (l: { surah: number; ayah: number; word: number }) => ({ ayah: indexOf(l.surah, l.ayah) ?? 0, word: l.word - 1 });
    session.subscribe((e) => {
      const out: ReciteEvent[] = [];
      if (e.type === 'position') { const o = e.observed[0]; if (o && e.state === 'locked') out.push({ kind: 'at', ...pos(o.word), confidence: o.confidence }); else out.push({ kind: 'searching' }); }
      if (e.type === 'checker') { const l = e.location as { surah: number; ayah: number; word: number }; out.push({ kind: 'check', id: e.id, state: e.state, error: e.errorClass, confidence: (e as { confidence?: number }).confidence ?? null, ...pos(l) }); }
      out.forEach(onEvent);
    });
    let mic: Listening; try { mic = await listen(session, { onLevel: (db) => onLevel(Math.max(0, Math.min(1, (db + 58) / 42))) }); } catch (e) { session.dispose(); if (e instanceof MicrophoneError && e.reason === 'denied') throw new Error('The microphone is off for Quran Ultra. Turn it on in your phone settings to recite.'); throw e; }
    return { stop: async () => { await mic.stop(); session.dispose(); } };
  },
};
