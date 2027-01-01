import { memo, useId, useMemo } from 'react';
import { draw, type Art, type Ink } from './art';
const CSS = `
.drawn{display:block;overflow:visible;width:100%;height:100%}
.drawn .sway{animation:dr-sway 7s ease-in-out infinite alternate}.drawn .flame{animation:dr-flame 3.4s ease-in-out infinite alternate}.drawn .twinkle{animation:dr-tw 4s ease-in-out infinite}.drawn .breathe{animation:dr-br 7s ease-in-out infinite alternate;transform-origin:50% 50%}.drawn .drift{animation:dr-dr 46s ease-in-out infinite alternate}.drawn .rise{animation:dr-rise 12s linear infinite}.drawn .shoot{opacity:0;animation:dr-sh 11s linear infinite}
@keyframes dr-sway{from{transform:rotate(-1.9deg)}to{transform:rotate(1.9deg)}}@keyframes dr-flame{0%{opacity:.72}40%{opacity:1}70%{opacity:.8}100%{opacity:.96}}@keyframes dr-tw{0%,100%{opacity:.18;transform:scale(.7)}50%{opacity:1;transform:scale(1.05)}}@keyframes dr-br{from{opacity:.7;transform:scale(.96)}to{opacity:1;transform:scale(1.03)}}@keyframes dr-dr{from{transform:translateX(-7%)}to{transform:translateX(7%)}}@keyframes dr-rise{0%{opacity:0;transform:translateY(14px)}20%{opacity:.9}80%{opacity:.7}100%{opacity:0;transform:translateY(-34px)}}@keyframes dr-sh{0%{opacity:0;transform:translateX(70px)}1%{opacity:1}7%{opacity:0;transform:translateX(-90px)}100%{opacity:0}}
.still-drawn *{animation:none!important}
@media (prefers-reduced-motion:reduce){.drawn *{animation:none!important}.drawn .shoot{opacity:0}}
`;
if (typeof document !== 'undefined' && !document.getElementById('drawn')) { const s = document.createElement('style'); s.id = 'drawn'; s.textContent = CSS; document.head.append(s); }
/** Puts a drawing on the page. The strings come only from art.ts, made of checked colours and numbers. */
export const Drawn = memo(function Drawn({ kind, ink, art, flip, fit = 'xMidYMid meet', speed = 100 }: { kind?: string; ink?: Omit<Ink, 'uid'>; art?: (uid: string) => Art; flip?: boolean; fit?: string; speed?: number }) {
  const uid = `d${useId().replace(/\W/g, '')}`; const a = useMemo(() => (art ? art(uid) : draw(kind!, { ...ink!, uid })), [art, kind, ink, uid]);
  const html = useMemo(() => ({ __html: `<svg xmlns="http://www.w3.org/2000/svg" class="drawn${speed === 0 ? ' still-drawn' : ''}" viewBox="0 0 ${a.w} ${a.h}" preserveAspectRatio="${fit}"${flip ? ' style="transform:scaleX(-1)"' : ''} aria-hidden="true">${a.svg}</svg>` }), [a, flip, fit, speed]);
  return <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }} dangerouslySetInnerHTML={html} />;
});
