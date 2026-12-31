import { useMemo } from 'react';
import { useSettings } from '../state/settings';
import { useCatalogue } from './catalogue';
import { forYou, learned, type ForYou, type Taste } from './foryou';
import { useListening } from './player';
export const tasteNow = (anyway = false): Taste => { const l = useListening.getState(); return { liked: l.liked, stars: l.favourites, log: l.log ?? [], reciter: useSettings.getState().reciter, all: useCatalogue.getState().list, now: new Date(), anyway }; };
/** Worked out when the page opens and when the choice of voice changes, so nothing moves while it is being read. */
export function useForYou(anyway = false): ForYou | null { const on = useSettings((s) => s.learn); const reciter = useSettings((s) => s.reciter); const all = useCatalogue((c) => c.list); const stars = useListening((s) => s.favourites); const sittings = useListening((s) => s.log?.length ?? 0); const hour = new Date().getHours(); return useMemo(() => (on || anyway ? forYou(tasteNow(anyway)) : null), [on, anyway, reciter, all, stars, sittings, hour]); } // eslint-disable-line react-hooks/exhaustive-deps
export const whatIsLearned = () => (useSettings.getState().learn ? learned(tasteNow()) : []);
