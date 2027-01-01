import { AYAHS } from '../data/quran';
import { rulesIn } from '../data/tajweed';
import type { ReciteEvent } from './types';
/** One mistake on the page: where it starts, how many words it covers, and whether it is sure enough to be red. */
export interface Slip { id: string; ayah: number; word: number; words: number; error: string; confidence: number | null; sure: boolean; /** When it was said, in ms. */ ms?: number; /** The reciter went back and said it right. */ fixed?: boolean; /** Left as it is, by choice. */ left?: boolean; /** The reciter has gone back to it. */ back?: boolean }
type Check = Extract<ReciteEvent, { kind: 'check' }>;
/** Mistakes of memory, as opposed to how a letter was said. */
export const MEMORY = new Set(['wrong_word', 'changed_word', 'moved_word', 'omitted_word', 'added_word', 'skipped_passage']);
/** Sounds written in more than one way: a nasal before another letter, and a letter with its bounce. */
const SAME: Record<string, string> = { 'ŋ': 'ن', 'ɱ': 'م', 'ɫ': 'ل', 'ʀ': 'ر', Q: 'ق', T: 'ط', B: 'ب', J: 'ج', D: 'د' };
const letters = (s: string) => [...s].map((c) => SAME[c] ?? c).filter((c) => /[\u0621-\u064a]/.test(c)).join('').replace(/(.)\1+/g, '$1');
/** The "and" and the "so" that are written onto the front of a word. */
const LINK = new Set(['و', 'ف']);
/** How many sounds must change to turn one word into the other, as a share of the longer one. */
function apart(x: string, y: string) { let row = Array.from({ length: y.length + 1 }, (_, i) => i); for (let i = 1; i <= x.length; i++) { const next = [i]; for (let j = 1; j <= y.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); row = next; } return row[y.length] / Math.max(1, x.length, y.length); }
/** Only part of the word was caught: what was heard is its beginning or its end, and nothing else. */
const partly = (want: string, said: string) => { const w = letters(want), s = letters(said); return !!s && s.length < w.length && (w.startsWith(s) || w.endsWith(s)); };
/**
 * Whether a letter was lost, or one gained. A report about holding a sound brings the words around it along, so there only a lost
 * "and" or "so" at the front can be told: the rest of the word is there and its first letter is not.
 */
function off(want: string, said: string, hold: boolean) {
  const w = letters(want), s = letters(said); if (!s) return false; if (!hold) return Math.abs(s.length - w.length) === 1;
  return s.length < w.length || (w.length > 2 && LINK.has(w[0]) && !s.includes(w) && s.includes(w.slice(1)));
}
/**
 * Only the edge of the word was too quiet to hear. The hamza that opens an ayah or closes a word is often just a breath, and no
 * Arabic word begins with a bare vowel, so one that seems to was joined late. (An "and" or "so" at the front
 * is left out of this, because leaving it off is a mistake people really make.)
 */
function breath(want: string, said: string) {
  if (!said || want === said) return false; if (want.endsWith('ء') && want.slice(0, -1) === said) return true; const tail = said.replace(/^[aiuāīū]+/, '');
  return (want.startsWith('ء') && want.slice(1) === said) || (!LINK.has(want[0]) && tail !== said && tail.length > 1 && want.endsWith(tail) && want.length - tail.length <= 3);
}
/**
 * What kind of slip a report is, or nothing when it is no slip at all. A word that came out as a near twin (a different letter or
 * ending) is reported as a letter said differently. For someone reciting from memory it is the wrong word, so it counts as one.
 */
export function sense(e: Pick<Check, 'state' | 'error' | 'want' | 'said'> & { confidence?: number | null }): string | null {
  const want = e.want ?? '', said = e.said ?? ''; if (e.state === 'resolved') return e.error;
  if (e.state === 'uncertain' && want && e.error !== 'omitted_word') {
    // Doubtful reports are often half a word, a word of a single sound, or the right word through a bad microphone. Those are let go.
    if (want.length < 3 && (letters(said).length < 2 || said[0] === want[0])) return null; if (e.error === 'wrong_word' && (partly(want, said) || ((e.confidence ?? 0) < 0.93 && apart(want, said) < 0.45))) return null; if (e.error === 'consonant_other' && letters(said).length !== letters(want).length && !(LINK.has(want[0]) && letters(want).slice(1) === letters(said))) return null;
  }
  if (MEMORY.has(e.error)) return e.error === 'wrong_word' && breath(want, said) ? null : e.error;
  if (breath(want, said)) return null;
  if (e.error === 'consonant_other' || e.error === 'short_vowel' || e.error === 'long_vowel') return 'changed_word';
  // A report about length or doubling can hide a word that lost or gained a whole letter.
  if (said && !e.error.startsWith('consonant') && e.state === 'confirmed' && off(want, said, e.error !== 'vowel_length')) return 'changed_word'; return e.error;
}
/** How sure a doubtful report must be to be shown, and to be shown as a mistake. Set by planting mistakes in real recordings (see docs/recitation.md). */
const BAR: Record<string, [number, number]> = { wrong_word: [0.8, 0.93], changed_word: [0.75, 0.99], omitted_word: [0.93, 0.97], added_word: [0.85, 0.93], skipped_passage: [0.9, 2] };
/**
 * What to do with one report. The checker calls a slip "uncertain" when it is sure the written word was not said but not what was
 * said instead. That is still a mistake, so it is shown. A doubtful note on pronunciation is not worth a warning.
 */
export function verdict(e: Pick<Check, 'state' | 'error' | 'confidence' | 'due'>, /** How many words this is from where the reciter is now. */ away = 0): 'red' | 'amber' | 'clear' | 'wait' {
  const c = e.confidence ?? 0;
  if (e.state === 'resolved') return 'clear'; if (e.state === 'confirmed') return e.error === 'changed_word' ? (c >= 0.7 ? 'red' : c >= 0.45 ? 'amber' : 'clear') : MEMORY.has(e.error) ? 'red' : /* How a letter was said is a softer judgement, and sometimes wrong, so it is a quiet note and never an alarm. */ c >= 0.6 ? 'amber' : 'clear'; if (e.state === 'suspected') return e.due ? 'red' : 'wait';
  // Ahead of the reciter, an uncertain report means the checker lost its way, not that the reciter did.
  const bar = BAR[e.error]; if (!bar || away > 2) return 'clear'; return c >= bar[1] ? 'red' : c >= bar[0] ? 'amber' : 'clear';
}
/** Where a word sits in the letters of its ayah. */
const place = (ayah: number, word: number): [number, number] => { const w = AYAHS[ayah].split(' '); const from = w.slice(0, word).join(' ').length + (word ? 1 : 0); return [from, from + (w[word]?.length ?? 0)]; };
/** A note about a rule is only worth hearing where the mushaf has that rule. Anything else is the checker mishearing. */
export function possible(error: string, ayah: number, word: number): boolean {
  const [a, b] = place(ayah, word); const rules = () => rulesIn(ayah, a, b);
  if (error === 'ghunna') return rules().some((r) => r.family === 'nasal'); if (error === 'qalqalah') return rules().some((r) => r.family === 'bounce'); if (error === 'missing_shadda') return AYAHS[ayah].slice(a, b).includes('\u0651'); return true;
}
/** The rule behind a slip, to explain it. */
export function ruleFor(error: string, ayah: number, word: number) {
  const family = { ghunna: ['nasal'], qalqalah: ['bounce'], vowel_length: ['six', 'five', 'stop'], long_vowel: ['six', 'five', 'stop'] }[error]; if (!family) return undefined; const [a, b] = place(ayah, word); return rulesIn(ayah, a, b).find((r) => r.family && family.includes(r.family));
}
/**
 * How many words were passed over. A skip is reported at its first word only, so the rest is worked out from where the reciter is now.
 * Words are counted along the whole passage. `heard` holds the ones that were followed, `starts` where each ayah begins.
 */
export function reach(error: string, at: number, now: number, heard: ReadonlySet<number>, starts: readonly number[]): number {
  if (error !== 'omitted_word' && error !== 'skipped_passage') return 1;
  if (error === 'skipped_passage') { const from = starts.filter((s) => s <= now).pop() ?? 0; const end = from > at && now - from <= 3 ? from : now - 2; return Math.max(1, end - at); }
  let n = 1; while (at + n < now - 1 && !heard.has(at + n)) n++; return n;
}
