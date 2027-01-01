import type { TilawaSession } from '@tilawa/core';
export type ReciteEvent = { /** From the quick ear, which follows the voice and judges nothing. */ live?: true } & ({ kind: 'at'; ayah: number; word: number; confidence: number; /** When it was said, in ms from the start. */ ms?: number } | { kind: 'searching' } | { kind: 'known'; /** The place has been found, and what was said so far comes again, judged as this passage. */ from: number; to: number } | { kind: 'maybe'; /** Where this could be, likeliest first. */ places: { ayah: number; word: number; confidence: number }[] } | { kind: 'check'; id: string; state: 'suspected' | 'confirmed' | 'resolved' | 'uncertain'; error: string; confidence: number | null; /** A skipped word that has been read past: worth showing now. */ due?: boolean; /** The sounds the word is made of, and the sounds that were heard in its place. */ want?: string; said?: string; ayah: number; word: number; ms?: number });
/** The recitation as it was heard. It lives in memory and is gone when the page closes. */
export interface Tape { readonly ms: number; play: (from: number, to: number, tell?: (ms: number | null) => void) => () => void }
export interface ReciteOptions { /** The passage, as positions in the whole Quran. Left out, it finds the place by itself and follows anywhere. */ span?: [number, number]; /** Only looks for the place, and judges nothing. */ find?: boolean; onEvent: (e: ReciteEvent) => void; onProgress: (f: number) => void; onLevel: (l: number) => void; /** Listening broke off by itself. */ onFail?: (why: string) => void }
export interface ReciteEngine { available: boolean; /** Fetches what it can before the button is pressed. */ warm?: () => void; /** Asks for the microphone and loads the model, so a lesson can run without another touch. */ ready: (onProgress: (f: number) => void) => Promise<void>; start: (o: ReciteOptions) => Promise<{ stop: () => Promise<void>; tape: Tape | null }> }
/** A wrong word is decided as the next one begins, and a skipped word once two more have been read, instead of two ayahs later. Letters are always checked, because a word swapped for its near twin is heard as a letter. */
export const POLICY = { confirm: { after: 'next-word' as const }, confirmOmission: { afterWords: 2 }, minConfidence: 0.5, pronunciation: true };
/** Passes on what the checker reports, in the app's own terms. */
export function relay(session: TilawaSession, indexOf: (s: number, a: number) => number | null, tell: (e: ReciteEvent) => void) {
  const pos = (l: { surah: number; ayah: number; word: number }) => ({ ayah: indexOf(l.surah, l.ayah) ?? 0, word: l.word - 1 });
  session.subscribe((e) => {
    if (e.type === 'position') { const o = e.observed[0]; if (o && e.state === 'locked') tell({ kind: 'at', ...pos(o.word), confidence: o.confidence, ms: e.timeMs }); else { tell({ kind: 'searching' }); if (e.observed.length) tell({ kind: 'maybe', places: e.observed.slice(0, 4).map((x) => ({ ...pos(x.word), confidence: x.confidence })) }); } }
    if (e.type === 'checker') tell({ kind: 'check', id: e.id, state: e.state, error: e.errorClass, confidence: (e as { confidence?: number }).confidence ?? null, due: !!(e as { due?: true }).due, want: String((e as { expected?: unknown }).expected ?? ''), said: String((e as { observed?: unknown }).observed ?? ''), ms: e.timeMs, ...pos(e.location as { surah: number; ayah: number; word: number }) });
  });
}
/** What each kind of slip means, in plain words. */
const swap = (a: string, b: string) => `The ${a} may have sounded like ${b}`;
export const SLIPS: Record<string, string> = {
  wrong_word: 'A different word was heard', changed_word: 'This word came out differently', moved_word: 'This word was not said in its place', omitted_word: 'This word was not heard', added_word: 'An extra word was heard near here', skipped_passage: 'A passage was passed over from here',
  short_vowel: 'A short vowel sounded different', long_vowel: 'A long vowel sounded different', vowel_length: 'The length of a vowel was off', missing_shadda: 'The doubling (shaddah) was not clear', madd_natural: 'The natural madd was too short or too long',
  tafkheem: 'The heaviness of a letter was off', ghunna: 'The nasal sound (ghunnah) was not clear', qalqalah: 'The bounce (qalqalah) was not clear', consonant_h_ha: swap('ح', 'ه'), consonant_ain_hamza: swap('ع', 'ء'), consonant_sad_sin: swap('ص', 'س'), consonant_dad_dal: swap('ض', 'د'), consonant_ta_ta: swap('ط', 'ت'), consonant_qaf_kaf: swap('ق', 'ك'), consonant_dhal_zay: swap('ذ', 'ز'), consonant_tha_sin: swap('ث', 'س'), consonant_zha_dhal: swap('ظ', 'ذ'), consonant_kha_ha: swap('خ', 'ح'), consonant_shin_sin: swap('ش', 'س'), consonant_other: 'A letter sounded different',
};
export const slipText = (k: string) => SLIPS[k] ?? 'Something sounded different here';
/** How loud a moment is, from 0 to 1. It begins far below a normal voice, so that someone reciting under his breath still counts as speaking. */
export const loudness = (db: number) => Math.max(0, Math.min(1, (db + 78) / 62));
