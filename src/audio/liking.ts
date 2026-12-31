import type { Reciter } from './reciters';
/** What someone keeps coming back to. Each search, choice and minute of listening adds a little, and it fades over a month, so the order follows them when their taste changes. */
export type Liked = Record<string, { n: number; at: number }>;
export const LIKE = { searched: 1, opened: 1, played: 2, chosen: 3, minute: 0.25 } as const;
const HALF = 30 * 86400000;
export const liking = (l: Liked, id: string, now = Date.now()) => { const x = l[id]; return x ? x.n * 0.5 ** (Math.max(0, now - x.at) / HALF) : 0; };
export const like = (l: Liked, id: string, n: number, now = Date.now()): Liked => ({ ...l, [id]: { n: Math.min(200, liking(l, id, now) + n), at: now } });
/** From here on a reciter counts as one of theirs. One search is not enough, two or three are. */
export const YOURS = 2.5;
/** The same list with their own reciters first: starred ones, then the ones they search for and play most. The rest keep their order. */
export function rank(list: Reciter[], l: Liked, stars: string[] = [], now = Date.now()): Reciter[] {
  const v = new Map(list.map((r) => { const n = liking(l, r.id, now); return [r.id, (stars.includes(r.id) ? 1000 : 0) + (n < 0.5 ? 0 : n)]; }));
  return list.map((r, i) => ({ r, i })).sort((a, b) => v.get(b.r.id)! - v.get(a.r.id)! || a.i - b.i).map((x) => x.r);
}
