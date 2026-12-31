import { describe, expect, it } from 'vitest';
import { LIKE, YOURS, like, liking, rank, type Liked } from '../src/audio/liking';
import { RECITERS } from '../src/audio/reciters';
const day = 86400000; const ids = (l: Liked, stars: string[] = [], now = 0) => rank(RECITERS, l, stars, now).map((r) => r.id);
describe('learning which reciters someone likes', () => {
  it('keeps the usual order for someone new', () => expect(ids({})).toEqual(RECITERS.map((r) => r.id)));
  it('moves a reciter to the top after repeated searches', () => { let l: Liked = {}; for (let i = 0; i < 3; i++) l = like(l, 'budair', LIKE.searched, 0); expect(ids(l)[0]).toBe('budair'); expect(liking(l, 'budair', 0)).toBeGreaterThan(YOURS); });
  it('puts starred reciters above all', () => expect(ids(like({}, 'budair', 50, 0), ['jaber']).slice(0, 2)).toEqual(['jaber', 'budair']));
  it('follows a change of taste', () => { let l = like({}, 'budair', 10, 0); l = like(l, 'jaber', 6, 60 * day); expect(ids(l, [], 60 * day)[0]).toBe('jaber'); });
  it('never loses or repeats anyone', () => expect(new Set(ids(like({}, 'budair', 5, 0))).size).toBe(RECITERS.length));
});
