import { divide, type Grade } from './schedule';
import { Pulse, Track } from '../recite/track';
import type { Slip } from '../recite/judge';
import type { ReciteEvent } from '../recite/types';

/** hear: the reciter plays it. read: repeat it, looking. recall: from memory. join: with what came before. whole: all of it. */
export type Kind = 'hear' | 'read' | 'recall' | 'join' | 'whole';
export interface Step { kind: Kind; from: number; to: number }
export type Piece = [number, number];

/** A few words at a time, whole ayahs only. A tiny ending joins the piece before it. */
export function pieces(from: number, to: number, words: (a: number) => number): Piece[] {
  const out = divide(from, to, words, 8); const n = (p: Piece) => { let c = 0; for (let a = p[0]; a <= p[1]; a++) c += words(a); return c; };
  if (out.length > 1 && n(out[out.length - 1]) < 6) { const last = out.pop()!; out[out.length - 1] = [out[out.length - 1][0], last[1]]; } return out;
}
/** The order a teacher would take: hear a piece, repeat it, say it from memory, join it to the ones before, and at the end all of it. */
export function lesson(list: Piece[], known: boolean): Step[] {
  const all: Step = { kind: 'whole', from: list[0][0], to: list[list.length - 1][1] }; if (known) return [all]; const out: Step[] = [];
  list.forEach(([from, to], i) => { out.push({ kind: 'hear', from, to }, { kind: 'read', from, to }); if (list.length > 1) out.push({ kind: 'recall', from, to }); if (i > 0 && i < list.length - 1) out.push({ kind: 'join', from: list[Math.max(0, i - 2)][0], to }); }); return [...out, all];
}
export interface Result { /** Ayahs with a mistake of memory. */ wrong: number[]; helps: Record<number, number>; /** Whether the end was reached. */ complete: boolean; /** Passed over by choice. */ skipped?: boolean }
/** One whispered word is allowed. More than that, and it is not yet known. */
export const passed = (r: Result) => !!r.skipped || (r.complete && !r.wrong.length && Object.values(r.helps).reduce((a, b) => a + b, 0) <= 1);
const troubled = (r: Result, s: Step) => { const a = [...new Set([...r.wrong, ...Object.keys(r.helps).map(Number)])]; return a.length ? a : [s.from]; };
/** What to do after an attempt. Something missed is heard again and tried again, and after that left for another day. */
export function next(steps: Step[], at: number, r: Result, tries: number, list: Piece[]): { steps: Step[]; weak: number[] } {
  const s = steps[at]; if (passed(r)) return { steps, weak: [] }; const weak = troubled(r, s); const after = steps.slice(at + 1), before = steps.slice(0, at + 1); const again = (x: Step[]) => ({ steps: [...before, ...x, ...after], weak: s.kind === 'read' ? [] : weak });
  if (tries >= (s.kind === 'recall' ? 3 : 2)) return { steps, weak }; if (s.kind === 'read' || s.kind === 'recall') return again([{ kind: 'hear', from: s.from, to: s.to }, s]);
  const mend = list.filter(([a, b]) => weak.some((w) => w >= a && w <= b)).slice(0, 3); return again([...mend.flatMap(([from, to]): Step[] => [{ kind: 'hear', from, to }, { kind: 'recall', from, to }]), s]);
}
/** How well it is known, from reciting all of it. */
export function gradeOf(whole: Result[]): Grade { const first = whole[0]; if (!first) return 'forgot'; if (passed(first) && !first.skipped && !Object.keys(first.helps).length) return 'fluent'; if (whole.some((r) => !r.skipped && (passed(r) || (r.complete && r.wrong.length <= 1)))) return 'hesitant'; return 'forgot'; }

export type Phase = 'idle' | 'loading' | 'hear' | 'open' | 'turn' | 'check' | 'after' | 'paused' | 'error' | 'done';
export interface View { phase: Phase; step: Step | null; track: Track | null; /** Changes whenever the track does. */ beat: number; /** The mistake just made. */ last: Slip | null; good: boolean; tries: number; learned: Piece[]; pct: number; error: string; /** The place is nearly as loud as the reciter. */ noisy?: boolean; grade: Grade | null; weak: number[] }
export interface Tools {
  play: (from: number, to: number) => Promise<void>; hush: () => void;
  ready: (pct: (f: number) => void) => Promise<void>;
  listen: (from: number, to: number, tell: (e: ReciteEvent) => void, level: (l: number) => void) => Promise<{ stop: () => Promise<void> }>;
  turn: () => void; slip: () => void; well: () => void; finish: (g: Grade, weak: number[], all: Track | null) => void; words: (a: number) => number; now?: () => number; wait?: (ms: number) => Promise<void>;
}
type Nudge = 'skip' | 'hint' | 'again' | 'done' | 'go';
/** Leads a lesson by itself, so the phone can be put down: it plays, listens, whispers a word when someone is stuck, and decides what comes next. */
export class Coach {
  view: View = { phase: 'idle', step: null, track: null, beat: 0, last: null, good: false, tries: 0, learned: [], pct: 0, error: '', grade: null, weak: [] };
  readonly list: Piece[]; private steps: Step[]; private at = 0; private tries: Record<string, number> = {}; private wholes: Result[] = []; private all: Track | null = null; private closed = false; private mic: { stop: () => Promise<void> } | null = null; private ask: ((n: Nudge) => void) | null = null; private ears = new Set<(v: View) => void>();
  constructor(from: number, to: number, known: boolean, private t: Tools) { this.list = pieces(from, to, t.words); this.steps = lesson(this.list, known); }
  on(f: (v: View) => void) { this.ears.add(f); return () => { this.ears.delete(f); }; }
  private put(v: Partial<View>) { this.view = { ...this.view, ...v, beat: this.view.beat + 1 }; if (!this.closed) this.ears.forEach((f) => f(this.view)); }
  private now() { return (this.t.now ?? Date.now)(); } private wait(ms: number) { return this.t.wait ? this.t.wait(ms) : new Promise<void>((r) => setTimeout(r, ms)); }
  nudge(n: Nudge) { const f = this.ask; if (f) f(n); }
  private nudged() { return new Promise<Nudge>((r) => { this.ask = (n) => { this.ask = null; r(n); }; }); }
  async close() { this.closed = true; this.ask?.('done'); this.t.hush(); const m = this.mic; this.mic = null; await m?.stop().catch(() => {}); }
  /** Tries something until it works or the person moves on. */
  private async sure(f: () => Promise<void>): Promise<boolean> { for (;;) { try { await f(); return true; } catch (e) { if (this.closed) return false; this.put({ phase: 'error', error: e instanceof Error ? e.message : 'Something went wrong.' }); if ((await this.nudged()) === 'skip') return false; if (this.closed) return false; } } }
  async start() {
    this.put({ phase: 'loading', pct: 0, error: '' }); try { await this.t.ready((pct) => this.put({ pct })); } catch (e) { this.put({ phase: 'idle', error: e instanceof Error ? e.message : 'Listening could not start.' }); return; }
    while (!this.closed && this.at < this.steps.length) {
      const step = this.steps[this.at]; const key = `${step.kind}${step.from}-${step.to}`; const tries = this.tries[key] ?? 0; this.put({ step, track: null, last: null, tries, good: false });
      if (step.kind === 'hear') { await this.sure(async () => { this.put({ phase: 'hear', error: '' }); const skip = this.nudged(); await Promise.race([this.t.play(step.from, step.to), skip]); this.ask = null; this.t.hush(); }); this.at++; continue; }
      const r = await this.attempt(step); if (this.closed) return; if (!r) { this.at++; continue; } if (r === 'again') continue;
      this.tries[key] = tries + 1; if (step.kind === 'whole') this.wholes.push(r); const good = passed(r); const n = next(this.steps, this.at, r, tries + 1, this.list); this.steps = n.steps; const weak = [...new Set([...this.view.weak, ...n.weak])];
      const learned = good && !r.skipped && step.kind !== 'read' ? this.list.filter(([a, b]) => (a >= step.from && b <= step.to) || this.view.learned.some((x) => x[0] === a)) : this.view.learned; if (good && !r.skipped) this.t.well();
      this.put({ phase: 'after', good, weak, learned, tries: tries + 1 }); const go = this.nudged(); await Promise.race([this.wait(r.skipped ? 50 : good ? 1100 : 3800), go]); this.ask = null; this.at++;
    }
    if (this.closed) return; const grade = gradeOf(this.wholes); this.t.finish(grade, this.view.weak, this.all); this.put({ phase: 'done', grade, step: null, track: this.all });
  }
  private async attempt(step: Step): Promise<Result | 'again' | null> {
    const track = new Track(step.from, step.to); let pulse: Pulse | null = null; let skipped = false, redo = false, over = false; this.put({ track });
    const ok = await this.sure(async () => { this.put({ phase: 'open', error: '' }); this.mic = await this.t.listen(step.from, step.to, (e) => { const s = track.on(e); pulse?.word(track.go, this.now()); if (s) { this.t.slip(); this.put({ last: s }); } else this.put({}); }, (l) => pulse?.level(l, this.now())); });
    if (!ok) return null; if (this.closed) { await this.mic?.stop().catch(() => {}); return null; } pulse = new Pulse(this.now()); this.t.turn(); this.put({ phase: 'turn' }); let helps = 0;
    const hint = () => { helps++; track.help(helps > 1 ? 3 : 1); pulse!.rest(this.now()); this.put({}); };
    while (!over && !this.closed) {
      const said = await Promise.race([this.nudged(), this.wait(150).then(() => null)]);
      if (said === 'skip') { skipped = over = true; break; } if (said === 'done') { over = true; break; } if (said === 'again') { redo = over = true; break; } if (said === 'hint') { hint(); continue; }
      if (pulse.noisy !== !!this.view.noisy) this.put({ noisy: pulse.noisy }); const st = pulse.state(track.total, this.now()); if (st === 'done') over = true;
      if (st === 'away') { await this.hang(); if (this.closed) return null; this.put({ phase: 'paused' }); const n = await this.nudged(); if (n === 'skip') return null; return 'again'; }
      // Looking at the page, nobody needs a word whispered. From memory, after four whispers the reciter is heard again.
      if (st === 'stuck') { if (step.kind === 'read') { if (track.go >= 0) over = true; else pulse.rest(this.now()); } else if (helps >= 4) over = true; else hint(); }
    }
    this.ask = null; await this.hang(); track.settle(); if (this.closed) return null; if (redo) return 'again';
    const complete = track.far >= track.total - 2 || track.total <= 2 && track.far >= 0; if (step.kind === 'whole' && !skipped) this.all = track; // A mistake put right without help counts as one whispered word, no more.
    const helps2 = { ...track.helped }; for (const x of track.slips) if (x.fixed) helps2[x.ayah] = (helps2[x.ayah] ?? 0) + 1; return { wrong: track.wrong, helps: helps2, complete, skipped };
  }
  private async hang() { const m = this.mic; this.mic = null; if (!this.closed) this.put({ phase: 'check' }); await m?.stop().catch(() => {}); }
}
