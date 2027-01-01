import { useRouter as useExpoRouter } from 'expo-router';
// @ts-expect-error there are no types for this one
import { flushSync } from 'react-dom';
import { useMemo } from 'react';

/**
 * Movement in the browser. A page opens out of the place that was touched and goes back into it. The browser does the drawing with
 * pictures of the two pages, on the graphics chip, so it stays smooth while the next page is still being built.
 */
type Kind = 'push' | 'pop' | 'up' | 'down' | 'tab' | 'melt';
type Doc = Document & { startViewTransition?: (f: () => Promise<void> | void) => { finished: Promise<void>; ready: Promise<void>; updateCallbackDone: Promise<void>; skipTransition: () => void } };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const TURNS = typeof document !== 'undefined' && 'startViewTransition' in document;
const at = { x: 50, y: 45 }; const from: { x: number; y: number }[] = []; let busy = 0;
const TABS = new Set(['/', '/quran', '/listen', '/hifz', '/study']);
const here = () => { const b = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, ''); const p = location.pathname.startsWith(b) ? location.pathname.slice(b.length) : location.pathname; return p.replace(/\/index\.html$/, '/').replace(/(.)\/$/, '$1') || '/'; };
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
function run(kind: Kind, change: () => Promise<void> | void, origin = at) {
  const d = document as Doc; if (!d.startViewTransition || still() || document.visibilityState !== 'visible') { void change(); return; }
  const el = document.documentElement; const id = ++busy; el.dataset.go = kind; el.style.setProperty('--gx', `${origin.x}%`); el.style.setProperty('--gy', `${origin.y}%`);
  const t = d.startViewTransition(change); const end = () => { if (id === busy) delete el.dataset.go; };
  t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {}); t.finished.then(end, end);
}
/** The address changes once the next page has been drawn. */
function turn(kind: Kind, go: () => void, origin?: { x: number; y: number }) { run(kind, async () => { const was = location.href; go(); for (let i = 0; i < 40 && location.href === was; i++) await wait(8); await wait(24); }, origin); }
const pathOf = (href: unknown) => String(typeof href === 'string' ? href : (href as { pathname?: string })?.pathname ?? '').split('?')[0].replace('/(tabs)', '') || '/';
export function useRouter(): ReturnType<typeof useExpoRouter> {
  const r = useExpoRouter();
  return useMemo(() => {
    const open = (f: typeof r.push): typeof r.push => (href, o) => { const to = pathOf(href), now = here(); if (to === now) { soften(() => f(href, o)); return; } if (TABS.has(to)) { turn(TABS.has(now) ? 'tab' : 'pop', () => f(href, o)); return; } from.push({ ...at }); turn(to === '/player' ? 'up' : 'push', () => f(href, o)); };
    const leave = <A extends unknown[]>(f: (...a: A) => void) => (...a: A) => turn(here() === '/player' ? 'down' : 'pop', () => f(...a), from.pop());
    return { ...r, push: open(r.push), navigate: open(r.navigate), replace: (href, o) => { const to = pathOf(href); if (TABS.has(to)) leave(r.replace)(href, o); else turn(here() === '/player' ? 'down' : 'melt', () => r.replace(href, o)); }, back: leave(r.back), dismissTo: leave(r.dismissTo) as typeof r.dismissTo };
  }, [r]);
}
/** Makes a change on the same page melt in instead of jumping. */
export function soften(change: () => void) { run('melt', () => flushSync(change)); }
/** A tab grows the last little way into place as it is opened. */
export function settle(node: unknown, dir: number) {
  const el = node as HTMLElement | null; if (!el?.animate || still()) return;
  el.style.transformOrigin = `${dir > 0 ? 100 : 0}% 60%`; el.animate([{ opacity: TURNS ? 1 : 0, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' });
}

const CSS = `
::view-transition{pointer-events:none;background:#050506}
::view-transition-old(root),::view-transition-new(root){animation-duration:.5s;animation-timing-function:cubic-bezier(.32,.72,.15,1);animation-fill-mode:both;transform-origin:var(--gx) var(--gy);will-change:transform,opacity}
html[data-go=push]::view-transition-new(root),html[data-go=pop]::view-transition-old(root),html[data-go=up]::view-transition-new(root),html[data-go=down]::view-transition-old(root){mix-blend-mode:normal;z-index:2}
html[data-go=push]::view-transition-old(root),html[data-go=up]::view-transition-old(root),html[data-go=pop]::view-transition-new(root),html[data-go=down]::view-transition-new(root){mix-blend-mode:normal;transform-origin:50% 50%}
html[data-go=push]::view-transition-new(root){animation-name:go-open}
html[data-go=push]::view-transition-old(root){animation-name:go-under}
html[data-go=pop]::view-transition-old(root){animation-name:go-close;animation-duration:.42s}
html[data-go=pop]::view-transition-new(root){animation-name:go-over}
html[data-go=up]::view-transition-new(root){animation-name:go-rise;animation-duration:.5s}
html[data-go=up]::view-transition-old(root){animation-name:go-under;animation-duration:.5s}
html[data-go=down]::view-transition-old(root){animation-name:go-fall;animation-duration:.36s;animation-timing-function:cubic-bezier(.4,0,.7,.3)}
html[data-go=down]::view-transition-new(root){animation-name:go-over}
html[data-go=tab]::view-transition-old(root),html[data-go=melt]::view-transition-old(root){animation:none;mix-blend-mode:normal}
html[data-go=tab]::view-transition-new(root),html[data-go=melt]::view-transition-new(root){animation:go-melt .24s cubic-bezier(.3,.6,.3,1) both;mix-blend-mode:normal}
@keyframes go-melt{from{opacity:0}}
@keyframes go-open{0%{opacity:0;transform:scale(.84);clip-path:inset(0 round 44px)}28%{opacity:1}100%{opacity:1;transform:none;clip-path:inset(0 round 0)}}
@keyframes go-close{0%{opacity:1;transform:none;clip-path:inset(0 round 0)}15%{opacity:1}50%{opacity:0}100%{opacity:0;transform:scale(.84);clip-path:inset(0 round 44px)}}
@keyframes go-under{30%{opacity:.25}to{opacity:.25;transform:scale(1.035)}}
@keyframes go-over{from{opacity:.2;transform:scale(1.035)}}
@keyframes go-rise{from{transform:translateY(100%);clip-path:inset(0 round 44px)}to{transform:none;clip-path:inset(0 round 0)}}
@keyframes go-fall{from{transform:none}to{transform:translateY(100%)}}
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
    const left = Math.max(0, 110 - (performance.now() - h.began)); const { down, light, el } = h;
    setTimeout(() => { const now = getComputedStyle(el).transform; down?.cancel(); if (down && now !== 'none') { const m = new DOMMatrix(now); const k = m.a || 1; el.animate([{ transform: `scale(${k})` }, { transform: `scale(${1 + (1 - k) * 0.35})`, offset: 0.45 }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,.6,.3,1)', composite: 'add' }); } if (light) { light.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => light.remove(), 430); } }, left);
  };
  addEventListener('pointerdown', (e) => {
    at.x = Math.round((e.clientX / innerWidth) * 100); at.y = Math.round((e.clientY / innerHeight) * 100); release(false);
    const el = (e.target as Element).closest?.('[role=button],[role=tab],[role=switch],[role=link],button') as HTMLElement | null; if (!el || el.getAttribute('aria-disabled') === 'true' || e.button > 0) return; const b = el.getBoundingClientRect(); if (b.width * b.height > innerWidth * innerHeight * 0.6) return;
    const h = { id: e.pointerId, el, began: 0, wait: 0, x: e.clientX, y: e.clientY }; held = h; h.wait = window.setTimeout(() => press(h), e.pointerType === 'touch' ? 45 : 0);
  }, { capture: true, passive: true });
  addEventListener('pointerup', () => release(true), { capture: true, passive: true }); addEventListener('pointercancel', () => release(false), { capture: true, passive: true });
}
