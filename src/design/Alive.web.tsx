import { memo } from 'react';
import { useSettings } from '../state/settings';
import { useTheme } from './theme';

/**
 * Life in a background picture: stars that breathe, a green light in the sky, now and then a falling star. Only places and
 * see-through-ness change, which the graphics chip does by itself, so it costs the page nothing while it scrolls.
 */
const CSS = `
.alive{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.alive i{position:absolute;display:block;border-radius:50%;background:radial-gradient(circle,#fff 0 18%,rgba(226,240,255,.55) 32%,transparent 70%);animation:al-star var(--t) ease-in-out var(--d) infinite both}
.alive b{position:absolute;left:-30%;width:160%;height:46%;border-radius:50%;opacity:.2}
.alive u{position:absolute;top:9%;left:78%;width:120px;height:1.6px;border-radius:2px;background:linear-gradient(90deg,#fff,rgba(214,234,255,.5) 25%,transparent);transform-origin:0 50%;opacity:0;animation:al-fall 23s linear 6s infinite}
@keyframes al-star{0%,100%{opacity:.12;transform:scale(.7)}50%{opacity:.75;transform:scale(1.1)}}
@keyframes al-fall{0%{opacity:0;transform:rotate(-32deg) translateX(0)}.4%{opacity:.95}3.2%{opacity:0;transform:rotate(-32deg) translateX(-340px)}100%{opacity:0;transform:rotate(-32deg) translateX(-340px)}}
@media (prefers-reduced-motion:reduce){.alive{display:none}}
`;
if (typeof document !== 'undefined' && !document.getElementById('alive')) { const s = document.createElement('style'); s.id = 'alive'; s.textContent = CSS; document.head.append(s); }
const STARS = Array.from({ length: 9 }, (_, i) => ({ x: (i * 61.8 + 7) % 98, y: 1 + ((i * 37.3) % 19), s: 4 + ((i * 7) % 5), t: 3.4 + ((i * 1.7) % 4.2), d: -((i * 2.3) % 7) }));
export const Alive = memo(function Alive({ n, veil = 0, clear }: { n: number; veil?: number; clear?: boolean }) {
  const th = useTheme(); const dust = useSettings((s) => s.dust); if (!th.dark || dust === 'off' || (n !== 1 && n !== 2 && n !== 3)) return null;
  const list = dust === 'quiet' ? STARS.slice(0, 4) : STARS;
  return <div className="alive" aria-hidden style={{ opacity: Math.max(0.25, 1 - veil) }}>
    {n !== 2 ? <><b style={{ top: '2%', background: 'radial-gradient(closest-side,rgba(64,214,150,.85),transparent)' }} /><b style={{ top: '26%', background: 'radial-gradient(closest-side,rgba(38,160,140,.75),transparent)' }} /></> : null}
    {clear ? list.map((s, i) => <i key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, ['--t' as string]: `${s.t}s`, ['--d' as string]: `${s.d}s` }} />) : null}{clear ? <u /> : null}
  </div>;
});
