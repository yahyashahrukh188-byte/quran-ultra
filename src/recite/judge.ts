import { AYAHS } from '../data/quran';
import { rulesIn } from '../data/tajweed';
import type { ReciteEvent } from './types';
/** One mistake on the page: where it starts, how many words it covers, and whether it is sure enough to be red. */
export interface Slip { id: string; ayah: number; word: number; words: number; error: string; confidence: number | null; sure: boolean; /** When it was said, in ms. */ ms?: number; /** The reciter went back and said it right. */ fixed?: boolean; /** Left as it is, by choice. */ left?: boolean; /** The reciter has gone back to it. */ back?: boolean }
type Check = Extract<ReciteEvent, { kind: 'check' }>;
/** Mistakes of memory, as opposed to how a letter was said. */
export const MEMORY = new Set(['wrong_word', 'omitted_word', 'added_word', 'skipped_passage']);
/**
 * What to do with one report. The checker calls a different word "uncertain" when it is sure the written word was not said but
 * not what was said instead. That is still a mistake, so it is shown. A doubtful note on pronunciation is not worth a warning.
 */
export function verdict(e: Pick<Check, 'state' | 'error' | 'confidence' | 'due'>, /** How many words this is from where the reciter is now. */ away = 0): 'red' | 'amber' | 'clear' | 'wait' {
  const c = e.confidence ?? 0;
  if (e.state === 'resolved') return 'clear'; if (e.state === 'confirmed') return MEMORY.has(e.error) || c >= 0.6 ? 'red' : 'amber'; if (e.state === 'suspected') return e.due ? 'red' : 'wait';
  // Far from the reciter's place, an uncertain report means the checker lost its way, not that the reciter did.
  if (!MEMORY.has(e.error) || Math.abs(away) > 6) return 'clear'; if (e.error === 'wrong_word') return c >= 0.93 ? 'red' : c >= 0.7 ? 'amber' : 'clear'; return c >= 0.9 ? 'amber' : 'clear';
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
