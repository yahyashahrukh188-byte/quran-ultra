/** Lets a finger or a mouse work on the preview itself: touch a part to choose it, hold and drag to move it, drop colours and new parts on it. */
export interface Hands { chosen: () => string | null; choose: (id: string | null) => void; order: (ids: string[]) => void; remove: (id: string) => void; fixed: (id: string) => boolean }
interface Row { el: HTMLElement; ids: string[]; top: number; h: number }
const GAP = 14; const KEY = '#E0B25C';
export function stage(frame: HTMLIFrameElement, hands: Hands) {
  const doc = () => frame.contentDocument!; const parts = () => [...doc().querySelectorAll<HTMLElement>('[id^="part-"]')].filter((e) => e.offsetParent !== null); const idOf = (e: HTMLElement) => e.id.slice(5);
  const partAt = (x: number, y: number) => (doc().elementFromPoint(x, y)?.closest('[id^="part-"]') as HTMLElement | null) ?? null; const inside = (x: number, y: number) => { const r = frame.getBoundingClientRect(); const k = r.width / 390; return { x: (x - r.left) / k, y: (y - r.top) / k, on: x > r.left && x < r.right && y > r.top && y < Math.min(r.bottom, frame.parentElement!.getBoundingClientRect().bottom) }; };
  const scroller = (): HTMLElement | null => { let e = parts()[0]?.parentElement ?? null; while (e && e !== doc().body) { if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight) return e; e = e.parentElement; } return null; };
  const rows = (): Row[] => { const out: Row[] = []; const s = scroller()?.scrollTop ?? 0; for (const p of parts()) { const el = p.parentElement!; const l = out[out.length - 1]; if (l?.el === el) { l.ids.push(idOf(p)); continue; } const r = el.getBoundingClientRect(); out.push({ el, ids: [idOf(p)], top: r.top + s, h: r.height }); } return out; };
  let line: HTMLElement | null = null; let bin: HTMLElement | null = null; let hot: string | null = null;
  function mark() { if (!frame.contentDocument) return; const c = hands.chosen(); for (const p of parts()) { const on = idOf(p) === (hot ?? c); p.style.outline = on ? `2px solid ${KEY}` : ''; p.style.outlineOffset = '4px'; p.style.borderRadius = on ? '14px' : ''; p.style.touchAction = idOf(p) === c ? 'none' : ''; } }
  /** Runs once the app has drawn the new order, before it is shown, so nothing jumps. */
  const redrawn = (f: () => void) => { let done = false; const go = () => { if (done) return; done = true; o.disconnect(); f(); mark(); }; const root = parts()[0]?.parentElement?.parentElement ?? doc().body; const o = new (doc().defaultView as unknown as typeof globalThis).MutationObserver(go); o.observe(root, { childList: true, subtree: true }); setTimeout(go, 260); };
  function ready() {
    const d = doc(); if (d.documentElement.dataset.hands) { mark(); return; } d.documentElement.dataset.hands = '1'; const w = d.defaultView!;
    const css = d.createElement('style'); css.textContent = '*{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}[id^="part-"]{cursor:grab}'; d.head.append(css);
    line = d.createElement('div'); line.style.cssText = `position:fixed;left:18px;right:18px;height:4px;border-radius:2px;background:${KEY};z-index:9999;display:none;pointer-events:none`; bin = d.createElement('div'); bin.textContent = 'Drop here to remove'; bin.style.cssText = 'position:fixed;left:18px;right:18px;bottom:14px;height:64px;border-radius:20px;display:none;place-items:center;font:600 16px system-ui;color:#fff;background:#B23A2E;z-index:9998;pointer-events:none;transition:transform .15s'; d.body.append(line, bin);
    let at: { id: string; x: number; y: number; row: Row; all: Row[]; from: number; to: number; s0: number; touch: boolean; live: boolean } | null = null; let hold = 0; let raf = 0; let px = 0, py = 0;
    const lift = () => { if (!at) return; at.live = true; navigator.vibrate?.(12); hands.choose(at.id); at.row.el.style.cssText += ';position:relative;z-index:50;transition:none;opacity:.96;filter:drop-shadow(0 12px 24px rgba(0,0,0,.55))'; if (!hands.fixed(at.id)) bin!.style.display = 'grid'; for (const r of at.all) if (r !== at.row) r.el.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)'; const s = scroller(); const roll = () => { if (!at) return; if (s) { const d0 = py < 90 ? -9 : py > w.innerHeight - 110 && py < w.innerHeight - 80 ? 9 : 0; if (d0) { s.scrollTop += d0; place(); } } raf = requestAnimationFrame(roll); }; raf = requestAnimationFrame(roll); place(); };
    const overBin = () => !!at && !hands.fixed(at.id) && py > w.innerHeight - 82;
    const place = () => { if (!at) return; const s = scroller()?.scrollTop ?? 0; const dy = py - at.y + (s - at.s0); at.row.el.style.transform = `translate(${(px - at.x) * 0.25}px, ${dy}px) scale(1.02)`; bin!.style.transform = overBin() ? 'scale(1.04)' : ''; const mid = at.row.top + at.row.h / 2 + dy; const others = at.all.filter((r) => r !== at!.row); let t = 0; for (const r of others) if (r.top + r.h / 2 < mid) t++; at.to = t; const step = at.row.h + GAP; at.all.forEach((r, i) => { if (r === at!.row) return; const k = i > at!.from ? i - 1 : i; r.el.style.transform = i > at!.from && k < t ? `translateY(${-step}px)` : i < at!.from && k >= t ? `translateY(${step}px)` : ''; }); };
    const clean = (l: Row[]) => { for (const r of l) for (const k of ['transform', 'transition', 'position', 'zIndex', 'opacity', 'filter'] as const) r.el.style[k] = ''; };
    const stop = () => { clearTimeout(hold); cancelAnimationFrame(raf); bin!.style.display = 'none'; };
    const down = (e: PointerEvent) => { if (!e.isPrimary || e.button) return; stop(); const p = partAt(e.clientX, e.clientY); px = e.clientX; py = e.clientY; if (!p) { at = null; return; } const all = rows(); const id = idOf(p); const from = all.findIndex((r) => r.ids.includes(id)); at = { id, x: px, y: py, row: all[from], all, from, to: from, s0: scroller()?.scrollTop ?? 0, touch: e.pointerType === 'touch', live: false }; if (at.touch && hands.chosen() !== id) hold = window.setTimeout(lift, 260); };
    const move = (e: PointerEvent) => { if (!at) return; px = e.clientX; py = e.clientY; if (at.live) { place(); return; } if (Math.hypot(px - at.x, py - at.y) < 7) return; if (!at.touch || hands.chosen() === at.id) lift(); else { clearTimeout(hold); at = null; } };
    const up = () => { const a = at; at = null; stop(); if (!a) return; if (!a.live) { hands.choose(hands.chosen() === a.id ? null : a.id); mark(); return; }
      if (py > w.innerHeight - 82 && !hands.fixed(a.id)) { redrawn(() => clean(a.all)); hands.remove(a.id); return; }
      const others = a.all.filter((r) => r !== a.row); if (a.to === a.from) { a.row.el.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)'; a.row.el.style.transform = ''; setTimeout(() => clean(a.all), 240); return; }
      const before = others.slice(0, a.to); const end = a.to > a.from ? before[before.length - 1].top + before[before.length - 1].h - a.row.h : others[a.to].top; a.row.el.style.transition = 'transform .2s cubic-bezier(.2,.8,.2,1)'; a.row.el.style.transform = `translateY(${end - a.row.top}px)`;
      setTimeout(() => { redrawn(() => clean(a.all)); hands.order([...others.slice(0, a.to), a.row, ...others.slice(a.to)].flatMap((r) => r.ids)); }, 200); };
    const cancel = () => { const a = at; at = null; stop(); if (a?.live) clean(a.all); };
    w.addEventListener('pointerdown', down, true); w.addEventListener('pointermove', move, true); w.addEventListener('pointerup', up, true); w.addEventListener('pointercancel', cancel, true); w.addEventListener('touchmove', (e) => { if (at?.live) e.preventDefault(); }, { passive: false, capture: true }); w.addEventListener('contextmenu', (e) => e.preventDefault(), true);
    // In the preview a touch chooses a part. It never opens it.
    for (const t of ['mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'keydown']) w.addEventListener(t, (e) => { e.stopImmediatePropagation(); if (t === 'click') e.preventDefault(); }, true);
    mark();
  }
  /** Something being carried over the preview from the panel. */
  const over = {
    colour(x: number, y: number): string | null | false { const p = inside(x, y); if (!p.on) { hot = null; mark(); return false; } const e = partAt(p.x, p.y); hot = e ? idOf(e) : null; mark(); return hot; },
    part(x: number, y: number): number | false { const p = inside(x, y); if (!p.on || !line) { if (line) line.style.display = 'none'; return false; } const l = parts().map((e) => e.getBoundingClientRect()); let n = 0; for (const r of l) if (r.top + r.height / 2 < p.y) n++; const top = n < l.length ? l[n].top - 9 : (l[l.length - 1]?.bottom ?? 80) + 5; line.style.display = 'block'; line.style.top = `${top}px`; const s = scroller(); if (s) s.scrollTop += p.y < 70 ? -8 : p.y > doc().defaultView!.innerHeight - 90 ? 8 : 0; return n; },
    end() { hot = null; if (line) line.style.display = 'none'; mark(); },
  };
  const visible = () => parts().map(idOf); const see = (id: string) => { parts().find((p) => idOf(p) === id)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  return { ready, mark, over, visible, see };
}
/** Carries a copy of something under the finger, from the panel to the preview. A touch without a drag is a press. */
export function carry(el: HTMLElement, on: { over: (x: number, y: number) => void; drop: (x: number, y: number) => void; end: () => void; press: () => void }) {
  el.style.touchAction = 'none'; el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => { if (!e.isPrimary || e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId); const x0 = e.clientX, y0 = e.clientY; let ghost: HTMLElement | null = null;
    const move = (m: PointerEvent) => { if (!ghost && Math.hypot(m.clientX - x0, m.clientY - y0) > 6) { ghost = el.cloneNode(true) as HTMLElement; ghost.classList.add('ghost'); document.body.append(ghost); } if (ghost) { ghost.style.transform = `translate(${m.clientX}px, ${m.clientY}px) translate(-50%, -70%)`; on.over(m.clientX, m.clientY); } };
    const done = (m: PointerEvent) => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', done); el.removeEventListener('pointercancel', done); if (ghost) { ghost.remove(); if (m.type === 'pointerup') on.drop(m.clientX, m.clientY); } else if (m.type === 'pointerup') on.press(); on.end(); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', done); el.addEventListener('pointercancel', done); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on.press(); } });
}
