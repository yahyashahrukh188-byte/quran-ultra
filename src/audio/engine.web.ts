import type { Engine, Remote, Status } from './engine';

/**
 * The browser player. Two audio elements take turns: one sounds while the other gets the next file ready. Both are
 * unlocked by the first touch, because iPhones refuse sound that no touch asked for. When the connection drops, it
 * keeps its place and tries again by itself, and only reports a problem once it has truly given up.
 */
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let pair: [HTMLAudioElement, HTMLAudioElement] | null = null; let owner: WebEngine | null = null;
const both = () => (pair ??= [new Audio(), new Audio()]);
if (typeof window !== 'undefined') {
  const unlock = () => { for (const a of both()) if (!a.src) { a.src = SILENCE; a.play().then(() => { if (a.src === SILENCE) a.pause(); }).catch(() => { if (a.src === SILENCE) a.removeAttribute('src'); }); } for (const n of ['touchend', 'click', 'keydown']) window.removeEventListener(n, unlock, true); };
  for (const n of ['touchend', 'click', 'keydown']) window.addEventListener(n, unlock, true);
}
const WAITS = [400, 1200, 2500, 5000, 8000, 12000];

class WebEngine implements Engine {
  currentIndex = 0; loop: Engine['loop']; isLoaded = false; spare = false; /** Whether this recording has sounded at all. */ private opened = false;
  private a: HTMLAudioElement; private b: HTMLAudioElement; private want = false; private rate = 1; private ready = -1; private hurried = false; private place: number | null = null; private tries = 0; private moved = Date.now(); private last = 0; private hear: ((s: Status) => void) | null = null; private clock: ReturnType<typeof setInterval>; private wait: ReturnType<typeof setTimeout> | null = null; private dead = false; private busy = false; private lost = false;
  constructor(private files: string[], loop: Engine['loop'], remote: Remote) {
    owner?.destroy(); owner = this; this.loop = loop; [this.a, this.b] = both(); this.mount(0); this.clock = setInterval(() => this.tick(), 90); window.addEventListener('online', this.back);
    const ms = navigator.mediaSession; if (ms) for (const [k, f] of [['play', remote.play], ['pause', remote.pause], ['nexttrack', remote.next], ['previoustrack', remote.previous]] as const) try { ms.setActionHandler(k, f); } catch { /* not offered here */ }
  }
  private back = () => { if (this.want && (this.lost || this.busy)) { this.tries = 0; this.lost = false; this.revive(true); } };
  private bind() {
    const a = this.a; this.unbind(this.b); a.ontimeupdate = () => this.tell(); a.onended = () => this.ended(); a.onloadedmetadata = () => { if (this.place !== null) { a.currentTime = this.place; this.place = null; } a.playbackRate = this.rate; this.tell(); };
    a.oncanplay = () => { this.isLoaded = this.opened = true; this.busy = false; this.tell(); }; a.onwaiting = () => { this.busy = true; this.tell(); }; a.onplaying = () => { this.busy = false; this.isLoaded = true; this.tell(); }; a.onerror = () => { if (a.src && a.src !== SILENCE) this.revive(); };
    a.onpause = () => { if (this.want && !a.ended && !this.wait && a.readyState > 2 && a === this.a) { this.want = false; this.tell(); } };
  }
  private unbind(x: HTMLAudioElement) { x.ontimeupdate = x.onended = x.onloadedmetadata = x.oncanplay = x.onwaiting = x.onplaying = x.onerror = x.onpause = null; }
  private put(x: HTMLAudioElement, uri: string) { x.preload = 'auto'; x.src = uri; x.defaultPlaybackRate = this.rate; x.playbackRate = this.rate; (x as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true; x.load(); }
  private mount(i: number) { this.calm(); this.currentIndex = i; this.place = null; this.isLoaded = false; this.opened = false; this.busy = true; this.ready = -1; this.hurried = false; this.tries = 0; this.moved = Date.now(); this.last = 0; this.unbind(this.a); this.put(this.a, this.files[i]); this.bind(); if (this.want) this.sound(); }
  private calm() { if (this.wait) clearTimeout(this.wait); this.wait = null; this.lost = false; }
  private following() { const n = this.currentIndex + 1; return n < this.files.length ? n : this.loop === 'all' ? 0 : -1; }
  private swap(i: number) { const old = this.a; this.unbind(old); this.a = this.b; this.b = old; this.calm(); this.currentIndex = i; this.ready = -1; this.hurried = false; this.place = null; this.tries = 0; this.moved = Date.now(); this.last = this.a.currentTime; this.isLoaded = this.opened = this.a.readyState > 1; this.busy = this.a.readyState < 3; this.bind(); old.pause(); this.a.playbackRate = this.rate; if (this.want) this.sound(); this.tell(); }
  private sound() { const a = this.a; a.play().catch((e: Error) => { if (this.dead || a !== this.a || e.name === 'AbortError') return; if (e.name === 'NotAllowedError') { this.want = false; this.tell(); } }); }
  private ended() { const n = this.following(); if (n < 0) { this.want = false; this.tell(true); return; } if (this.ready === n) this.swap(n); else this.mount(n); this.tell(); }
  /** Loads the same recording again from the same place. */
  private revive(now = false) {
    if (this.dead || this.wait) return; if (!this.want && !now) { this.isLoaded = false; return; } const at = this.place ?? (this.a.currentTime || this.last); if (navigator.onLine === false) { this.lost = true; this.busy = true; this.place = at; this.tell(); return; }
    if (this.tries >= (this.spare && !this.opened ? 2 : WAITS.length)) { this.want = false; this.tell(false, true); return; } this.busy = true;
    this.wait = setTimeout(() => { this.wait = null; if (this.dead) return; const uri = this.files[this.currentIndex]; this.unbind(this.a); this.put(this.a, uri); this.place = at; this.bind(); this.moved = Date.now(); if (this.want) this.sound(); }, now ? 0 : WAITS[this.tries]); this.tries++; this.tell();
  }
  private tick() {
    if (this.dead || !this.want) return; const t = this.a.currentTime; const now = Date.now(); if (Math.abs(t - this.last) > 0.01) { if (now - this.moved < 1000 && this.tries && t > this.last) this.tries = Math.max(0, this.tries - 0.02); this.last = t; this.moved = now; } else if (now - this.moved > 9000 && !this.wait && !this.lost) this.revive();
    const d = this.a.duration; const left = Number.isFinite(d) ? (d - t) / this.rate : Infinity; const n = this.following(); if (n >= 0 && this.ready !== n && (left < 40 || d < 45)) { this.ready = n; this.unbind(this.b); this.put(this.b, this.files[n]); } this.tell();
  }
  hurry(left: number) { if (this.hurried || !this.want || this.ready < 0 || this.ready !== this.following() || !(left > 0) || left > 0.3) return; this.hurried = true; const b = this.b; const a = this.a; setTimeout(() => { if (this.want && this.b === b && this.a === a && !a.paused) b.play().catch(() => {}); }, Math.max(0, ((left - 0.07) * 1000) / this.rate)); }
  /** News is always sent a moment later, never from inside a command, so a command given in answer to it cannot loop. */
  private due = false; private over = false; private gone = false;
  private tell(finished = false, failed = false) { this.over ||= finished; this.gone ||= failed; if (this.due) return; this.due = true; queueMicrotask(() => { this.due = false; const didJustFinish = this.over; const gave = this.gone; this.over = this.gone = false; if (this.dead) return; const d = this.a.duration; this.hear?.({ currentIndex: this.currentIndex, currentTime: this.place ?? this.a.currentTime, duration: Number.isFinite(d) ? d : 0, playing: this.want, isLoaded: this.isLoaded, isBuffering: this.busy, didJustFinish, failed: gave }); if (navigator.mediaSession) navigator.mediaSession.playbackState = this.want ? 'playing' : 'paused'; }); }
  get playbackRate() { return this.rate; } set playbackRate(v: number) { this.rate = v; for (const x of [this.a, this.b]) { x.defaultPlaybackRate = v; x.playbackRate = v; } }
  play() { this.want = true; this.moved = Date.now(); if (this.a.error || this.lost) { this.tries = 0; this.lost = false; this.revive(true); } else this.sound(); this.tell(); }
  pause() { this.want = false; this.calm(); this.a.pause(); if (this.hurried) { this.b.pause(); this.hurried = false; } this.tell(); }
  skipTo(i: number) { if (i < 0 || i >= this.files.length || i === this.currentIndex) return; this.a.pause(); if (this.ready === i) { if (this.b.currentTime > 0.05) this.b.currentTime = 0; this.swap(i); } else this.mount(i); }
  seekTo(s: number) { if (this.a.readyState > 0 && !this.wait) { this.place = null; this.a.currentTime = s; this.last = s; } else this.place = s; this.moved = Date.now(); }
  add(s: { uri: string }) { this.files.push(s.uri); }
  remove(i: number) { this.files.splice(i, 1); if (this.ready >= i) this.ready = -1; if (i < this.currentIndex) this.currentIndex--; }
  onStatus(f: (s: Status) => void) { this.hear = f; }
  describe(m: { title?: string; artist?: string; albumTitle?: string }) { try { if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title: m.title, artist: m.artist, album: m.albumTitle }); } catch { /* not offered here */ } }
  quiet() { if (navigator.mediaSession) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; } }
  destroy() { if (this.dead) return; this.want = false; this.dead = true; this.calm(); clearInterval(this.clock); window.removeEventListener('online', this.back); for (const x of [this.a, this.b]) { this.unbind(x); x.pause(); } if (owner === this) owner = null; }
}
export async function makeEngine(files: string[], loop: 'none' | 'all', remote: Remote): Promise<Engine> { return new WebEngine([...files], loop, remote); }
