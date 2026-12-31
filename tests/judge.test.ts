import { describe, expect, it } from 'vitest';
import { reach, verdict } from '../src/recite/judge';
const e = (state: 'suspected' | 'confirmed' | 'resolved' | 'uncertain', error: string, confidence: number, due = false) => verdict({ state, error, confidence, due });
describe('judging a recitation', () => {
  it('marks a different word red, even when the checker cannot tell what was said', () => { expect(e('uncertain', 'wrong_word', 0.98)).toBe('red'); expect(e('uncertain', 'wrong_word', 0.82)).toBe('amber'); expect(e('confirmed', 'wrong_word', 0.6)).toBe('red'); });
  it('marks a skipped word as soon as it has been read past', () => { expect(e('suspected', 'omitted_word', 0.99)).toBe('wait'); expect(e('suspected', 'omitted_word', 0.99, true)).toBe('red'); });
  it('takes a mark away when the reciter corrects himself', () => expect(e('resolved', 'wrong_word', 0.9)).toBe('clear'));
  it('does not warn about doubtful pronunciation', () => expect(e('uncertain', 'consonant_other', 0.68)).toBe('clear'));
  it('does not blame the reciter when the checker has lost its place', () => expect(verdict({ state: 'uncertain', error: 'wrong_word', confidence: 1, due: false }, -20)).toBe('clear'));
  it('covers a whole skipped ayah', () => expect(reach('skipped_passage', 10, 23, new Set(), [0, 10, 21])).toBe(11));
  it('covers two lost words, and only one when the next was heard', () => { expect(reach('omitted_word', 5, 10, new Set([7, 8]), [0])).toBe(2); expect(reach('omitted_word', 5, 10, new Set([6, 7]), [0])).toBe(1); });
});
