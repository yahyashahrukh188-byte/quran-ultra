import { useMemo } from 'react';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useListening, usePlayer } from '../audio/player';
import { isDue } from '../hifz/schedule';
import { mistakes } from '../hifz/mistakes';
import { useHifz } from '../state/hifz';
import { streak } from '../state/insights';
import { plan, useKhatm } from '../state/khatm';
import { today, useLibrary } from '../state/library';
import { useSettings } from '../state/settings';
import { readingHabits, upNext, type Known } from './upnext';
export function knownNow(): Known {
  const l = useLibrary.getState(), h = useHifz.getState(), d = today(); const k = useKhatm.getState(); const p = k.start ? plan(k.start, k.days, l.days) : null; const active = (x: string) => (l.days[x]?.length ?? 0) > 0 || (l.listened[x] ?? 0) >= 60;
  return { now: new Date(), reads: l.reads ?? [], lastRead: l.lastRead?.ayah ?? null, heard: useListening.getState().recent, playing: usePlayer.getState().surah !== null, due: h.portions.filter((x) => isDue(x, d)), mistakes: mistakes(h.takes), pagesLeft: p && !p.done ? Math.max(0, p.goal - p.todayDone) : null, readToday: active(d), run: streak(active, d), learn: useSettings.getState().learn };
}
/** Worked out each time the page is opened, so it is fresh but never moves under a finger. */
export function useUpNext(limit = 3) { const [n, set] = useState(0); useFocusEffect(useCallback(() => { set((x) => x + 1); }, [])); const on = usePlayer((s) => s.surah !== null); return useMemo(() => upNext(knownNow(), limit), [n, on, limit]); } // eslint-disable-line react-hooks/exhaustive-deps
/** Reading habits, and what is being worked on, for the memory page and the assistant. */
export function whatIsKnown(): string[] { const k = knownNow(); if (!k.learn) return []; const hard = k.mistakes.length; return [...readingHabits(k.reads, k.now), ...(hard ? [`Has ${hard} ${hard === 1 ? 'word' : 'words'} to put right in memorising`] : []), ...(k.run >= 3 ? [`Has come ${k.run} days in a row`] : [])]; }
