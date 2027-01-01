import { useRouter as useExpoRouter } from 'expo-router';
import { useMemo } from 'react';

/**
 * Movement in the browser. Only place, size and see-through-ness ever change, which the graphics chip does by itself. A new page is
 * drawn first and moves afterwards, so the work of building it never falls in the middle of a movement.
 */
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches; const DEEP = 'cubic-bezier(.22,.8,.24,1)', SLIDE = 'cubic-bezier(.32,.72,0,1)';
/** The page underneath moves a little too, and dims, so the one on top seems to lie over it. */
const UNDER = [{ transform: 'none', opacity: 1 }, { transform: 'translate3d(-24%,0,0)', opacity: 0.45 }], STAY = [{ opacity: 1 }, { opacity: 0.45 }];
export const TURNS = typeof document !== 'undefined' && 'animate' in Element.prototype;
let leaving = false;
const TABS = new Set(['/', '/quran', '/listen', '/hifz', '/study']);
const here = () => { const b = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, ''); const p = location.pathname.startsWith(b) ? location.pathname.slice(b.length) : location.pathname; return p.replace(/\/index\.html$/, '/').replace(/(.)\/$/, '$1') || '/'; };
const frames = (n: number, f: () => void) => { const go = () => (n-- > 0 ? requestAnimationFrame(go) : f()); go(); };
/** The pages of the app lie in one box, the newest last. All but the last are put out of sight. */
let box: HTMLElement | null = null;
const pages = (): HTMLElement[] => {
  if (!box?.isConnected) { box = null; for (const e of document.querySelectorAll<HTMLElement>('#stack div')) if (e.children.length && [...e.children].every((c) => { const k = getComputedStyle(c); return k.position === 'absolute' && k.visibility !== 'hidden'; })) { box = e; break; } }
  return box ? ([...box.children] as HTMLElement[]) : [];
};
/** A page that comes back into sight would play its first appearance again, so that is skipped to its end. */
const show = (e: HTMLElement) => { const gone = getComputedStyle(e).display === 'none'; e.style.setProperty('display', 'flex', 'important'); if (gone) for (const a of e.getAnimations({ subtree: true })) if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); };
 const hide = (e: HTMLElement) => { const l = pages(); if (e.isConnected && l[l.length - 1] !== e) e.style.setProperty('display', 'none', 'important'); };
/** Opens a page over the one before it. */
function open(go: () => void, up: boolean) {
  const was = pages(); const under = was[was.length - 1]; if (!under || still() || !box) { go(); return; }
  let done = false; const eye = new MutationObserver(() => { const l = pages(); const top = l[l.length - 1]; if (done || !top || top === under) return; done = true; eye.disconnect(); arrive(top); });
  const arrive = (top: HTMLElement) => {
    show(under); top.style.willChange = 'transform'; const t = { duration: up ? 460 : 400, easing: SLIDE, fill: 'both' as const };
    const all = [top.animate([{ transform: up ? 'translate3d(0,100%,0)' : 'translate3d(100%,0,0)' }, { transform: 'none' }], t), under.animate(up ? STAY : UNDER, t)]; all.forEach((a) => a.pause()); frames(2, () => all.forEach((a) => a.play()));
    const end = () => { top.style.willChange = ''; hide(under); all.forEach((a) => a.cancel()); }; all[0].finished.then(end, () => {});
  };
  eye.observe(box, { childList: true }); setTimeout(() => eye.disconnect(), 1500); frames(1, go);
}
/** Lets the page on top go, and only then takes it away. */
function leave(go: () => void, down: boolean, home = false) {
  if (leaving) return; const l = pages(); const top = l[l.length - 1]; const under = home ? l[0] : l[l.length - 2]; if (!top || !under || top === under || still()) { go(); return; }
  leaving = true; show(under); top.style.willChange = 'transform'; top.style.pointerEvents = 'none'; const t = { duration: down ? 340 : 340, easing: SLIDE, fill: 'both' as const };
  const all = [top.animate([{ transform: 'none' }, { transform: down ? 'translate3d(0,100%,0)' : 'translate3d(100%,0,0)' }], t), under.animate([...(down ? STAY : UNDER)].reverse(), t)]; all.forEach((a) => a.pause()); frames(2, () => all.forEach((a) => a.play()));
  // Only once it is out of sight is it taken away, so that work is never seen.
  const end = () => { leaving = false; all[1].cancel(); go(); setTimeout(() => { if (top.isConnected && pages().pop() === top) { all[0].cancel(); top.style.pointerEvents = ''; top.style.willChange = ''; } }, 700); }; all[0].finished.then(end, end);
}
const pathOf = (href: unknown) => String(typeof href === 'string' ? href : (href as { pathname?: string })?.pathname ?? '').split('?')[0].replace('/(tabs)', '') || '/';
export function useRouter(): ReturnType<typeof useExpoRouter> {
  const r = useExpoRouter();
  return useMemo(() => {
    const on = (f: typeof r.push): typeof r.push => (href, o) => { const to = pathOf(href), now = here(); if (to === now) { f(href, o); return; } if (TABS.has(to)) { if (TABS.has(now)) frames(1, () => f(href, o)); else leave(() => f(href, o), now === '/player', true); return; } open(() => f(href, o), to === '/player'); };
    const off = <A extends unknown[]>(f: (...a: A) => void, all = false) => (...a: A) => leave(() => f(...a), here() === '/player', all);
    return { ...r, push: on(r.push), navigate: on(r.navigate), replace: (href, o) => { if (TABS.has(pathOf(href))) off(r.replace, true)(href, o); else r.replace(href, o); }, back: off(r.back), dismissTo: off(r.dismissTo) as typeof r.dismissTo };
  }, [r]);
}
/** What changed on the page comes up softly. */
export function soften(change: () => void) { const e = touched?.closest('[data-page]')?.querySelector('[data-body]'); change(); if (!still()) e?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); }
/** A tab comes up over the one before it. The others are put away once they are covered, so only one is ever being drawn. */
const tabs = new Set<HTMLElement>(); let tidy = 0;
export function settle(node: unknown, on: boolean, first: boolean) {
  const el = node as HTMLElement | null; if (!el) return; const fresh = !tabs.has(el); tabs.add(el); if (!on) return;
  // Coming back from a page that lay over it, the tab is already there.
  const was = el.style.visibility === 'hidden' || fresh; el.style.visibility = ''; clearTimeout(tidy); tidy = window.setTimeout(() => tabs.forEach((x) => { if (!x.isConnected) tabs.delete(x); else if (x !== el) x.style.visibility = 'hidden'; }), 450);
  if (!was || first || still()) return; const body = el.querySelector<HTMLElement>('[data-body]'); if (!body) return;
  // The page itself is solid at once, and only what is on it fades up, so the words of two pages are never seen through each other.
  const a = body.animate([{ opacity: 0, transform: 'translate3d(0,16px,0)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: DEEP, fill: 'backwards' }); a.pause(); frames(1, () => a.play());
}
let touched: HTMLElement | null = null;
const CSS = `
.touch-light{position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none;z-index:1}
`;
const WARM = ['rgba(255,238,200,.26)', 'rgba(255,238,200,.10)'], BRIGHT = ['rgba(255,255,255,.5)', 'rgba(255,255,255,.18)'], DIM = ['rgba(120,90,30,.20)', 'rgba(120,90,30,.07)'];
/** What is touched gives under the finger, and a soft light spreads through it from the place it was touched. */
export function startTouch() {
  if (typeof document === 'undefined' || document.getElementById('go')) return;
  const s = document.createElement('style'); s.id = 'go'; s.textContent = CSS; document.head.append(s);
  let held: { id: number; el: HTMLElement; down?: Animation; light?: HTMLElement; began: number; wait?: number; x: number; y: number } | null = null;
  const press = (h: NonNullable<typeof held>) => {
    h.began = performance.now(); const b = h.el.getBoundingClientRect(); const big = Math.max(b.width, b.height); const scale = 1 - Math.min(0.13, 9 / big); const calm = still();
    if (!calm) h.down = h.el.animate([{ transform: 'none' }, { transform: `scale(${scale})` }], { duration: 130, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards', composite: 'add' });
    if (h.el.getAttribute('role') === 'switch') return;
    const style = getComputedStyle(h.el); const round = parseFloat(style.borderRadius) || 0; const gold = /rgb\(1[2-9]\d|rgb\(2\d\d/.test(style.backgroundColor); const light = document.body.dataset.tone === 'light' && !gold; const [a, c] = gold ? BRIGHT : light ? DIM : WARM;
    const small = big < 64; const reach = round || small ? Math.max(90, big * 0.75) : Math.min(b.height * 0.85, 150); const l = document.createElement('span'); l.className = 'touch-light'; l.ariaHidden = 'true'; if (small && !round) l.style.borderRadius = '50%';
    l.style.background = `radial-gradient(circle ${Math.round(reach)}px at ${Math.round(h.x - b.left)}px ${Math.round(h.y - b.top)}px,${a},${c} 45%,transparent)`; h.el.append(l); h.light = l; l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out', fill: 'forwards' });
  };
  const release = (tapped: boolean) => {
    const h = held; held = null; if (!h) return; clearTimeout(h.wait); if (!h.began) { if (!tapped) return; press(h); }
    // A quick tap still shows the whole movement.
    const left = Math.max(0, 110 - (performance.now() - h.began)); const { down, light, el } = h; const over = tapped ? 0.3 : 0;
    setTimeout(() => { const now = getComputedStyle(el).transform; down?.cancel(); if (down && now !== 'none') { const m = new DOMMatrix(now); const k = m.a || 1; el.animate([{ transform: `scale(${k})` }, { transform: `scale(${1 + (1 - k) * over})`, offset: 0.5 }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,.6,.3,1)', composite: 'add' }); } if (light) { light.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => light.remove(), 430); } }, left);
  };
  addEventListener('pointerdown', (e) => {
    release(false);
    const el = (e.target as Element).closest?.('[role=button],[role=tab],[role=switch],[role=link],button') as HTMLElement | null; if (!el || el.getAttribute('aria-disabled') === 'true' || e.button > 0) return; touched = el; const b = el.getBoundingClientRect(); if (b.width * b.height > innerWidth * innerHeight * 0.6) return;
    const h = { id: e.pointerId, el, began: 0, wait: 0, x: e.clientX, y: e.clientY }; held = h; h.wait = window.setTimeout(() => press(h), e.pointerType === 'touch' ? 85 : 0);
  }, { capture: true, passive: true });
  addEventListener('pointermove', (e) => { if (held && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 9) release(false); }, { capture: true, passive: true });
  addEventListener('pointerup', () => release(true), { capture: true, passive: true }); addEventListener('pointercancel', () => release(false), { capture: true, passive: true });
}
