import { type ComponentRef, type ReactNode, useEffect, useRef } from 'react';
import { View, type ViewStyle } from 'react-native';
import { moment } from '../design/when';
import { timeNow, useDraft } from '../design/live';
import type { Anim } from '../design/look';
import { EASES } from '../design/parts';
import { useSettings } from '../state/settings';
import { useToday } from '../ui/Rings';

/** Plays what the animation editor made. Only place, size, turn and see-through-ness change, apart from two slow glows, and it all stops when the phone asks for calm or the page is out of sight. */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function entrance(a: Anim): Keyframe[] {
  const d = a.dist ?? 24; const t = (x: string) => ({ opacity: 0, transform: x }); const end = { opacity: 1, transform: 'none' };
  switch (a.in) { case 'rise': return [t(`translate3d(0,${d}px,0)`), end]; case 'drop': return [t(`translate3d(0,${-d}px,0)`), end]; case 'left': return [t(`translate3d(${-d}px,0,0)`), end]; case 'right': return [t(`translate3d(${d}px,0,0)`), end]; case 'scale': return [t(`scale(${Math.max(0.2, 1 - d / 100)})`), end]; case 'spring': return [t(`scale(${Math.max(0.2, 1 - d / 60)})`), { opacity: 1, transform: 'scale(1.05)', offset: 0.6 }, { opacity: 1, transform: 'scale(.985)', offset: 0.8 }, end]; case 'reveal': return [{ clipPath: 'inset(0 0 100% 0)', opacity: 0.4 }, { clipPath: 'inset(0 0 0 0)', opacity: 1 }]; case 'blur': return [{ opacity: 0, filter: `blur(${d / 2}px)` }, { opacity: 1, filter: 'blur(0)' }]; default: return [{ opacity: 0 }, { opacity: 1 }]; }
}
export function loop(a: Anim): { k: Keyframe[]; alt: boolean } | null {
  const q = (a.amount ?? 100) / 100; if (a.loop === 'keys' && a.keys) return { k: a.keys.map((x) => ({ offset: x.at / 100, transform: `translate3d(${x.x ?? 0}px,${x.y ?? 0}px,0) scale(${(x.s ?? 100) / 100}) rotate(${x.r ?? 0}deg)`, opacity: (x.o ?? 100) / 100 })).map((x, i, l) => (i === 0 ? { ...x, offset: 0 } : i === l.length - 1 ? { ...x, offset: 1 } : x)), alt: false };
  switch (a.loop) { case 'float': return { k: [{ transform: `translate3d(0,${-5 * q}px,0)` }, { transform: `translate3d(0,${5 * q}px,0)` }], alt: true }; case 'sway': return { k: [{ transform: `rotate(${-2.2 * q}deg)` }, { transform: `rotate(${2.2 * q}deg)` }], alt: true }; case 'turn': return { k: [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], alt: false }; case 'pulse': return { k: [{ transform: 'scale(1)' }, { transform: `scale(${1 + 0.035 * q})` }], alt: true }; case 'glow': return { k: [{ filter: 'brightness(1)' }, { filter: `brightness(${1 + 0.22 * q})` }], alt: true }; case 'twinkle': return { k: [{ opacity: 1 }, { opacity: Math.max(0.1, 1 - 0.7 * q), offset: 0.4 }, { opacity: 1, offset: 0.55 }, { opacity: Math.max(0.2, 1 - 0.4 * q), offset: 0.8 }, { opacity: 1 }], alt: false }; case 'drift': return { k: [{ transform: `translate3d(${-9 * q}px,0,0)` }, { transform: `translate3d(${9 * q}px,0,0)` }], alt: true }; case 'fadeout': return { k: [{ opacity: 1 }, { opacity: Math.max(0, 1 - q) }], alt: true }; case 'shimmer': return { k: [{ filter: 'brightness(1) saturate(1)' }, { filter: `brightness(${1 + 0.35 * q}) saturate(1.15)`, offset: 0.5 }, { filter: 'brightness(1) saturate(1)' }], alt: false }; default: return null; }
}
const Goal = ({ run }: { run: () => void }) => { const all = useToday(); const full = all[0].done >= all[0].of; const was = useRef(full); useEffect(() => { if (full && !was.current) run(); was.current = full; }, [full, run]); return null; };
export function Motion({ a, id, style, children }: { a?: Anim; id: string; style?: ViewStyle; children: ReactNode }) {
  const ref = useRef<ComponentRef<typeof View>>(null); const key = JSON.stringify(a ?? null); const again = useDraft((s) => (s.play && (s.play.id === id || s.play.id === '*') ? s.play.n : 0)); const fire = useRef(() => {});
  useEffect(() => {
    const el = ref.current as unknown as HTMLElement | null; if (!el || !a) return; const live: Animation[] = []; let seen: IntersectionObserver | null = null; let id1 = 0;
    const play = () => { if (calm()) return; live.splice(0).forEach((x) => x.cancel()); const ease = EASES[a.ease ?? 'calm']; if (a.in) live.push(el.animate(entrance(a), { duration: a.dur ?? 600, delay: a.delay ?? 0, easing: ease, fill: 'backwards' })); const l = loop(a); if (l) live.push(el.animate(l.k, { duration: a.every ?? 5000, delay: (a.delay ?? 0) + (a.in ? (a.dur ?? 600) : 0), iterations: a.times ? a.times * (l.alt ? 2 : 1) : Infinity, direction: l.alt ? 'alternate' : 'normal', easing: a.loop === 'turn' ? 'linear' : 'ease-in-out', composite: 'add' })); }; fire.current = play;
    const on = a.on ?? 'open'; const wait = on === 'scroll' && !calm(); if (wait && a.in) el.style.opacity = '0';
    // Out of sight nothing moves, so nothing is spent.
    seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (wait && el.style.opacity === '0') { el.style.opacity = ''; play(); } else live.forEach((x) => { if (x.playState === 'paused') x.play(); }); } else live.forEach((x) => { if (x.playState === 'running') x.pause(); }); }, { threshold: wait ? 0.15 : 0 }); seen.observe(el);
    if (on === 'open' || again) play(); if (on === 'page') { let was = false; const o = new MutationObserver(() => { const now = el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden'; if (now && !was) play(); was = now; }); let p: HTMLElement | null = el; while (p && p.id !== 'stack') { o.observe(p, { attributes: true, attributeFilter: ['style'] }); p = p.parentElement; } play(); was = true; live.push({ cancel: () => o.disconnect(), playState: 'finished' } as unknown as Animation); }
    if (on === 'tap') el.addEventListener('pointerup', play); if (on === 'prayer' || on === 'ramadan') { const mark = () => { const s = useSettings.getState(); const m = moment(timeNow(), s); return on === 'ramadan' ? `${m.eve.month}-${m.eve.day}` : String(Object.values(m.marks).filter((x) => x <= m.minute).length); }; let was = mark(); id1 = window.setInterval(() => { const now = mark(); if (now !== was) { was = now; play(); } }, 15000); }
    return () => { live.forEach((x) => x.cancel()); seen?.disconnect(); clearInterval(id1); el.removeEventListener('pointerup', play); el.style.opacity = ''; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, again]);
  return <View ref={ref} style={style}>{a?.on === 'goal' ? <Goal run={() => fire.current()} /> : null}{children}</View>;
}
