import { surahOf, wordCount } from '../data/quran';
import { MEMORY, possible, reach, sense, verdict, type Slip } from './judge';
import type { ReciteEvent } from './types';

/** Follows one recitation of a passage: how far it has come, which words were heard, and what slipped. Nothing here touches the screen or the microphone. */
export class Track {
  readonly list: number[]; readonly offset: Record<number, number> = {}; readonly starts: number[] = []; readonly total: number;
  far = -1; here: { ayah: number; word: number } | null = null; lost = false; slips: Slip[] = [];
  /** Words shown because the reciter was stuck. */ shown = -1; /** Each ayah that needed help, and how often. */ helped: Record<number, number> = {};
  private heard = new Set<number>(); /** Words the checker took back a mistake on, although they were never heard in their place. */ private doubts = new Map<number, string>(); private last = -1; /** When each word was first said, in ms. */ readonly times = new Map<number, number>();
  /** Waits at a mistake until it is said right, when asked to. */ strict = false;
  /** Also marks how letters were said, not only the words. */ notes = true;
  /** How far the quick ear has followed the voice. The judging comes a moment later and never holds the words back. */ ahead = -1; private quick = false; private leap: number[] = [];
  /** Takes a word from the quick ear: it shows where the voice is, and judges nothing. */
  hear(e: ReciteEvent) {
    this.quick = true; if (e.kind === 'searching') { this.lost = true; return; } if (e.kind !== 'at' || e.ayah < this.from || e.ayah > this.to) return; this.lost = false; const n = this.offset[e.ayah] + e.word;
    // One word far down the page is more likely a look-alike than a leap. Three in a row are believed.
    if (this.go >= 0 && n > this.go + 30) { this.leap = [...this.leap.filter((k) => Math.abs(k - n) < 12), n]; if (new Set(this.leap).size < 3) return; } this.leap = []; this.here = { ayah: e.ayah, word: e.word }; if (n > this.ahead) this.ahead = n;
  }
  /** Goes on from a track that was opened for the same place before it was known for certain. */
  carry(t: Track) { this.quick = true; this.lost = t.lost; if (t.here && t.here.ayah >= this.from && t.here.ayah <= this.to) this.here = t.here; if (t.go >= 0) { const a = t.ayahAt(t.go); if (a >= this.from && a <= this.to) this.ahead = this.offset[a] + t.go - t.offset[a]; } }
  /** Nothing more will be said: what was judged is what counts. */
  settle() { if (this.far < 0) this.far = this.ahead; this.ahead = -1; this.here = null; }
  /** The last word said so far. */ get go() { return Math.max(this.far, this.ahead); }
  constructor(readonly from: number, readonly to: number) { this.list = Array.from({ length: to - from + 1 }, (_, i) => from + i); let n = 0; for (const a of this.list) { this.offset[a] = n; this.starts.push(n); n += wordCount(a); } this.total = n; }
  /** Takes in one report. Gives back a mistake only when it has just become certain. */
  on(e: ReciteEvent): Slip | null {
    if (e.live) { this.hear(e); return null; }
    if (e.kind === 'searching') { if (!this.quick) this.lost = true; return null; } if (e.kind === 'maybe' || e.kind === 'known') return null;
    if (e.ayah < this.from || e.ayah > this.to) { if (e.kind === 'at' && !this.quick) this.lost = false; return null; }
    if (e.kind === 'at') { if (!this.quick) { this.lost = false; this.here = { ayah: e.ayah, word: e.word }; } const n = this.offset[e.ayah] + e.word; this.heard.add(n); if (this.doubts.has(n)) { this.slips = this.slips.filter((x) => x.id !== this.doubts.get(n)); this.doubts.delete(n); } if (e.ms !== undefined && !this.times.has(n)) this.times.set(n, e.ms); if (n > this.far) this.far = n; this.mend(n); this.last = n; return null; }
    const word = Math.min(Math.max(0, e.word), wordCount(e.ayah) - 1); const error = sense(e); const shut = () => { this.slips = this.slips.filter((x) => x.id !== e.id); return null; };
    if (!error || (!this.notes && !MEMORY.has(error) && e.state !== 'resolved')) return shut(); if (!possible(error, e.ayah, word)) return null;
    const at = this.offset[e.ayah] + word; const beside = [at - 1, at + 1, at + 2].some((k) => this.heard.has(k));
    // Two words said the wrong way round, or another word in its place, are taken back once the reading goes on. Unless the word itself is then heard, the mistake stands.
    if (e.state === 'resolved' && e.error !== 'skipped_passage' && MEMORY.has(e.error) && (e.confidence ?? 0) >= 0.85 && !this.heard.has(at) && at <= this.far + 1) {
      const was = this.slips.find((x) => x.id === e.id); this.doubts.set(at, e.id); const slip: Slip = { id: e.id, ayah: e.ayah, word, words: 1, error: e.error === 'omitted_word' ? 'moved_word' : 'wrong_word', confidence: e.confidence, sure: !!was?.sure || (e.confidence ?? 0) >= 0.93, ms: was?.ms ?? this.times.get(at) ?? e.ms };
      this.slips = [...this.slips.filter((x) => x.id !== e.id), slip]; return slip.sure && !was?.sure ? slip : null;
    }
    const v = verdict({ ...e, error }, this.far < 0 || !beside ? 99 : at - this.far); if (v === 'wait') return null; const old = this.slips.find((x) => x.id === e.id);
    if (v === 'clear') { if (old) this.slips = this.slips.filter((x) => x.id !== e.id); return null; }
    // A doubtful report never softens one that was certain.
    if (v === 'amber' && this.slips.some((x) => x.id !== e.id && x.sure && !x.fixed && MEMORY.has(x.error) && this.offset[x.ayah] + x.word === at)) return shut();
    const slip: Slip = { id: e.id, ayah: e.ayah, word, words: old?.words ?? reach(error, at, this.far, this.heard, this.starts), error, confidence: e.confidence, sure: v === 'red', ms: old?.ms ?? this.times.get(at) ?? e.ms, fixed: old?.fixed, left: old?.left, back: old?.back };
    this.slips = [...this.slips.filter((x) => x.id !== e.id && !(this.offset[x.ayah] + x.word === at && x.error === error)), slip]; return slip.sure && !old?.sure ? slip : null;
  }
  private span(x: Slip): [number, number] { const a = this.offset[x.ayah] + x.word; return [a, a + x.words - 1]; }
  /** Going back over a mistake and saying it right puts it right. */
  private mend(n: number) { if (!this.slips.some((x) => x.sure && !x.fixed && MEMORY.has(x.error))) return; this.slips = this.slips.map((x) => { if (!x.sure || x.fixed || !MEMORY.has(x.error)) return x; const [a, b] = this.span(x); const back = x.back || (this.last > b && n <= b); return back && n === b ? { ...x, fixed: true, back: false } : back !== !!x.back && n >= a - 12 ? { ...x, back } : x; }); }
  /** The mistake being waited at. */
  get gate(): Slip | null { if (!this.strict) return null; let g: Slip | null = null; for (const x of this.slips) if (x.sure && !x.fixed && !x.left && MEMORY.has(x.error) && (!g || this.span(x)[0] < this.span(g)[0])) g = x; return g; }
  /** The last word to show as said. */
  get front() { const g = this.gate; return g ? Math.min(this.go, this.span(g)[0] - 1) : this.go; }
  leave() { const g = this.gate; if (g) this.slips = this.slips.map((x) => (x.id === g.id ? { ...x, left: true } : x)); }
  /** The ayah reached so far. */ get reached() { return this.go < 0 ? this.from : this.ayahAt(this.go); }
  /** Words said rightly, out of the words said, from 0 to 1. */
  get right() { const said = this.far + 1; if (said <= 0) return 0; const bad = new Set<number>(); for (const x of this.slips) if (x.sure && !x.fixed && MEMORY.has(x.error)) { const [a, b] = this.span(x); for (let k = a; k <= b; k++) bad.add(k); } return Math.max(0, 1 - bad.size / said); }
  /** Shows the next word or two, the way a teacher whispers them. */
  help(words = 1) { const k = Math.min(this.total - 1, Math.max(this.go, this.shown) + words); if (k <= this.shown) return; this.shown = k; const a = this.ayahAt(Math.min(this.total - 1, this.go + 1)); this.helped[a] = (this.helped[a] ?? 0) + 1; }
  ayahAt(k: number) { let a = this.from; for (const x of this.list) if (this.offset[x] <= k) a = x; return a; }
  /** Ayahs with a word wrong, missing or added, as opposed to a letter said differently. */
  get wrong() { return [...new Set(this.slips.filter((x) => x.sure && !x.fixed && MEMORY.has(x.error)).map((x) => x.ayah))]; }
  get helps() { return Object.values(this.helped).reduce((a, b) => a + b, 0); }
  /** Every marked word, counted along the passage. */
  marks() { const m = new Map<number, Slip>(); for (const x of this.slips) for (let i = 0; i < x.words; i++) { const k = this.offset[x.ayah] + x.word + i; if (!m.get(k)?.sure) m.set(k, x); } return m; }
  get surah() { return surahOf(this.from).n; }
}

/** Follows someone who starts anywhere. It works out the place, opens a track there, and opens another when the reading moves elsewhere. */
export class Finder {
  track: Track | null = null; places: { ayah: number; word: number; confidence: number }[] = []; readonly past: Track[] = []; private seen = new Set<number>(); private away: number[] = [];
  constructor(readonly strict = false, readonly notes = true) {}
  private open(from: number, to: number) { const t = new Track(from, to); t.strict = this.strict; t.notes = this.notes; return t; } private known = false;
  /** The track the judging belongs to. It can be behind the one on the page. */ private judged: Track | null = null; private quick = false;
  /** The quick ear: finds the place and follows the voice, straight away. */
  private hear(e: ReciteEvent): { slip: null; moved: boolean } {
    this.quick = true; const none = { slip: null, moved: false }; if (e.kind === 'maybe') { this.note(e.places); return none; } if (e.kind === 'searching') { this.track?.hear(e); return none; } if (e.kind !== 'at') return none;
    if (this.track && e.ayah >= this.track.from && e.ayah <= this.track.to) { this.away = []; this.track.hear(e); return none; } return { slip: null, moved: this.turn(e) };
  }
  /** What was judged, a moment later. It goes to the track it is about, even when the page has moved on. */
  private weigh(e: ReciteEvent): { slip: Slip | null; moved: boolean } {
    if (e.kind === 'maybe') return { slip: null, moved: false }; if (e.kind !== 'known') return { slip: this.judged?.on(e) ?? null, moved: false };
    const t = this.open(e.from, e.to); const last = this.judged; this.judged = t; const same = (x: Track | null | undefined) => !!x && x !== last && x.far < 0 && surahOf(x.from).n === surahOf(e.from).n && !this.weighed.has(x); this.weighed.add(t);
    if (same(this.track)) { t.carry(this.track!); this.track = t; return { slip: null, moved: true }; } const k = this.past.findLastIndex((x) => same(x)); if (k >= 0) { t.carry(this.past[k]); this.past[k] = t; return { slip: null, moved: false }; }
    if (this.track && this.track.go >= 0) { if (surahOf(this.track.from).n === surahOf(e.from).n) t.carry(this.track); this.past.push(this.track); } this.track = t; return { slip: null, moved: true };
  }
  private weighed = new Set<Track>(); private note(places: { ayah: number; word: number; confidence: number }[]) { this.places = places; for (const p of places) if (p.confidence >= 0.12) this.seen.add(p.ayah); }
  on(e: ReciteEvent): { slip: Slip | null; moved: boolean } {
    if (e.live) return this.hear(e); if (this.quick) return this.weigh(e);
    if (e.kind === 'maybe') { this.note(e.places); return { slip: null, moved: false }; }
    if (e.kind === 'known') { if (this.track && this.track.far >= 0 && (this.known || surahOf(this.track.from).n !== surahOf(e.from).n)) this.past.push(this.track); this.track = this.open(e.from, e.to); this.known = true; this.away = []; this.seen.clear(); return { slip: null, moved: true }; }
    if (e.kind === 'searching') { this.track?.on(e); return { slip: null, moved: false }; }
    if (e.kind === 'check') return { slip: this.track?.on(e) ?? null, moved: false };
    const t = this.track; if (t && e.ayah >= t.from && e.ayah <= t.to) { this.away = []; t.on(e); return { slip: null, moved: false }; } return { slip: null, moved: this.turn(e) };
  }
  /** A word outside the track. Once it is certain, another track is opened where the voice has gone. */
  private turn(e: Extract<ReciteEvent, { kind: 'at' }>): boolean {
    const t = this.track; // The Basmalah opens every surah, so by itself it does not mean Al-Fatihah.
    if (e.ayah === 0) { this.away = [0]; return false; }
    this.away = [...this.away.filter((a) => a === 0 || surahOf(a).n === surahOf(e.ayah).n), e.ayah]; if (t && this.away.filter((a) => a !== 0).length < 2) return false;
    let from = Math.min(...this.away.filter((a) => a !== 0)); const first = surahOf(from).first, near = from - 3; while (from > first && from > near && (this.seen.has(from - 1) || (from === 1 && this.away.includes(0)))) from--;
    if (t && t.go >= 0) this.past.push(t); const s = surahOf(from); this.track = this.open(from, s.first + s.count - 1); this.known = false; this.away = []; this.seen.clear(); if (this.quick) this.track.hear(e); else this.track.on(e); return true;
  }
}

/** Listens to the silence. Tells a slow reciter, who is still sounding, from one who has stopped. */
export class Pulse {
  private floor = 0.45; private top = 0; private loud: number; private moved: number; private far = -1; /** Whether any voice was heard at all. */ voice = false;
  constructor(private began: number) { this.loud = began; this.moved = began; }
  level(l: number, now: number) {
    this.floor = l < this.floor ? this.floor * 0.7 + l * 0.3 : Math.min(0.72, this.floor + 0.0006); this.top = l > this.top ? this.top * 0.6 + l * 0.4 : Math.max(this.floor, this.top - 0.0006);
    // What counts as a voice depends on the room and on the reciter: a whisper in a quiet room is one, and a crowd by itself is not.
    if (l > this.floor + Math.min(0.2, Math.max(0.1, (this.top - this.floor) * 0.4))) { this.loud = now; this.voice = true; }
    if (now - this.noted >= 100) { this.noted = now; this.past.push(l); if (this.past.length > 120) this.past.shift(); if (this.past.length === 120 && now - this.judged >= 5000) { this.judged = now; const s = [...this.past].sort((x, y) => x - y); this.din = s[9] > 0.4 && s[102] - s[9] < 0.15 ? this.din + 1 : 0; } }
  }
  private past: number[] = []; private noted = -1e9; private judged = -1e9; private din = 0;
  /** The place is nearly as loud as the reciter, and has been for a while. Holding the phone closer is what helps. */
  get noisy() { return this.din >= 2; }
  word(far: number, now: number) { if (far !== this.far) { this.far = far; this.moved = now; this.voice = true; } }
  /** Starts the wait again, after help was given. */ rest(now: number) { this.moved = now; this.loud = now; }
  state(total: number, now: number): 'on' | 'done' | 'stuck' | 'away' {
    const quiet = now - this.loud, still = now - this.moved;
    if (this.far >= total - 1 && (quiet > 900 || still > 3500)) return 'done'; if (total > 2 && this.far === total - 2 && quiet > 2000 && still > 2000) return 'done';
    if (!this.voice && now - this.began > 25000) return 'away'; if ((quiet > 3200 && still > 4200) || still > 11000) return 'stuck'; return 'on';
  }
}
