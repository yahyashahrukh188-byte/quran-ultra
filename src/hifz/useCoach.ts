import { useEffect, useMemo, useRef, useState } from 'react';
import { withSpring, type SharedValue } from 'react-native-reanimated';
import { play, stop, usePlayer } from '../audio/player';
import { wordCount } from '../data/quran';
import { spring } from '../design/theme';
import { reciteEngine } from '../recite/engine';
import { takeOf, useHifz } from '../state/hifz';
import { useSettings } from '../state/settings';
import { buzz, putRight, readyBuzz, wellDone, whisper, yourTurn } from '../ui/buzz';
import { Coach, type View } from './coach';

/** Plays a passage and waits for its end. */
function recital(from: number, to: number, times: number) {
  return new Promise<void>((done, fail) => {
    let began = false; let off = () => {}; const end = (e?: string) => { off(); if (e) fail(new Error(e)); else done(); };
    void play(from, { from, to, each: 1, whole: times, steady: true }).then(() => {
      const look = (s: ReturnType<typeof usePlayer.getState>) => { if (s.error) { end(s.error); return; } if (s.playing && s.time > 0) began = true; if (began && !s.playing && !s.loading && s.index >= s.clips.length - 1 && (s.time === 0 || s.time >= s.duration - 0.8)) end(); };
      off = usePlayer.subscribe(look); look(usePlayer.getState());
    });
  });
}
export function useCoach(from: number, to: number, known: boolean, times: number, level: SharedValue<number>) {
  const t = useRef(times); t.current = times; const [view, setView] = useState<View | null>(null);
  const coach = useMemo(() => new Coach(from, to, known, {
    words: wordCount, play: (a, b) => recital(a, b, t.current), hush: () => { if (usePlayer.getState().range) stop(); }, ready: (f) => reciteEngine.ready(f),
    listen: async (a, b, onEvent, hear) => { const m = await reciteEngine.start({ span: [a, b], onEvent, onProgress: () => {}, onLevel: (l) => { level.value = withSpring(l, spring.soft); hear(l); } }); return { stop: async () => { level.value = withSpring(0, spring.soft); await m.stop(); } }; },
    turn: yourTurn, slip: buzz, well: wellDone, right: putRight, whisper, strict: () => useSettings.getState().lessonWaits,
    finish: (g, weak, all) => { const h = useHifz.getState(); h.addPortion(from, to); h.grade(`${from}-${to}`, g, weak); if (all && all.far >= 0) h.addTake(takeOf(all)); },
  // A lesson is made once for a passage. Finishing it changes what is known, and must not begin it again.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [from, to, level]);
  useEffect(() => { setView(null); const off = coach.on(setView); return () => { off(); void coach.close(); }; }, [coach]);
  return { view: view ?? coach.view, coach, start: () => { readyBuzz(); stop(); void coach.start(); } };
}
