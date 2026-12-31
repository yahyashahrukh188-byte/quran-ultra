import { type ReactNode, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';

/** When a sideways drag last ended. A press that belongs to the same movement should do nothing. */
let dragged = 0; export const justSwiped = () => Date.now() - dragged < 250;
interface Props { index: number; count: number; width: number; onIndex: (i: number) => void; onDrag?: () => void; /** How many pages are kept ready on each side. */ near?: number; /** `live` is true once the page has come to rest. */ render: (i: number, live: boolean) => ReactNode }
const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/**
 * Turns pages the way an Arabic book does: the next one waits on the left. The page is moved by the browser itself, apart
 * from everything else the app is doing, and nothing is loaded or redrawn until it has come to rest, so it never stutters.
 */
export function Pager({ index, count, width, onIndex, onDrag, near = 2, render }: Props) {
  const [cur, setCur] = useState(index); const box = useRef<never>(null); const track = useRef<never>(null); const aim = useRef(index); const timer = useRef(0); const now = useRef({ cur, count, width, onIndex, onDrag, near }); now.current = { cur, count, width, onIndex, onDrag, near };
  const put = useCallback((x: number, ms = 0) => { const e = track.current as unknown as HTMLElement | null; if (!e) return; e.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.22, 0.78, 0.28, 1)` : 'none'; e.style.transform = `translate3d(${x}px,0,0)`; }, []);
  const where = () => { const e = track.current as unknown as HTMLElement | null; return e ? new DOMMatrixReadOnly(getComputedStyle(e).transform).m41 : 0; };
  useLayoutEffect(() => { clearTimeout(timer.current); aim.current = index; setCur(index); put(index * width); }, [index, width, put]); useEffect(() => () => clearTimeout(timer.current), []);
  const go = useCallback((to: number, speed = 0) => {
    const s = now.current; const i = Math.max(0, Math.min(s.count - 1, to)); aim.current = i; const left = Math.abs(i * s.width - where()); const ms = still() || left < 1 ? 0 : Math.round(Math.max(280, Math.min(480, speed > 0.2 ? (left / speed) * 2.4 : 440)));
    put(i * s.width, ms); clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { if (i === now.current.cur) return; startTransition(() => { setCur(i); now.current.onIndex(i); }); }, ms + 30);
  }, [put]);
  useEffect(() => {
    const e = box.current as unknown as HTMLElement | null; if (!e) return; let id: number | null = null; let x0 = 0, y0 = 0, from = 0; let on = false; let trail: [number, number][] = [];
    const down = (p: PointerEvent) => { if (!p.isPrimary || p.button) return; id = p.pointerId; x0 = p.clientX; y0 = p.clientY; on = false; trail = [[p.timeStamp, p.clientX]]; };
    const move = (p: PointerEvent) => {
      if (p.pointerId !== id) return; const s = now.current;
      if (!on) { const dx = Math.abs(p.clientX - x0), dy = Math.abs(p.clientY - y0); if (dy > 14 && dy > dx) { id = null; return; } if (dx < 7 || dx < dy * 1.15) return; on = true; x0 = p.clientX; from = where(); clearTimeout(timer.current); put(from); try { e.setPointerCapture(p.pointerId); } catch { /* the finger has already gone */ } if (Math.abs(aim.current - s.cur) >= s.near) { const k = aim.current; startTransition(() => { setCur(k); s.onIndex(k); }); } s.onDrag?.(); dragged = Date.now() + 5000; }
      trail.push([p.timeStamp, p.clientX]); while (trail.length > 2 && p.timeStamp - trail[0][0] > 90) trail.shift();
      const to = from + p.clientX - x0; const end = (s.count - 1) * s.width; put(to < 0 ? to * 0.3 : to > end ? end + (to - end) * 0.3 : to);
    };
    const up = (p: PointerEvent) => {
      if (p.pointerId !== id) return; id = null; if (!on) return; on = false; dragged = Date.now(); const s = now.current; const a = trail[0], b = trail[trail.length - 1]; const v = b[0] > a[0] && p.timeStamp - b[0] < 80 ? (b[1] - a[1]) / (b[0] - a[0]) : 0; const dx = p.clientX - x0;
      const pull = where() - aim.current * s.width; const far = Math.abs(pull) > s.width * 0.28; const flick = Math.abs(v) > 0.22 && v * dx > 0 && Math.abs(dx) > 10; const back = Math.abs(v) > 0.22 && v * pull < 0;
      go(aim.current + (flick ? Math.sign(v) : far && !back ? Math.sign(pull) : 0), Math.abs(v));
    };
    let sum = 0, quiet = 0; const step = (d: number) => { now.current.onDrag?.(); go(aim.current + d); };
    const key = (k: KeyboardEvent) => { if ((k.target as HTMLElement)?.matches?.('input,textarea')) return; if (k.key === 'ArrowLeft') step(1); else if (k.key === 'ArrowRight') step(-1); };
    const wheel = (w: WheelEvent) => { if (Math.abs(w.deltaX) <= Math.abs(w.deltaY) || Date.now() < quiet) return; sum += w.deltaX; if (Math.abs(sum) > 40) { step(sum < 0 ? 1 : -1); sum = 0; quiet = Date.now() + 650; } };
    e.addEventListener('pointerdown', down); e.addEventListener('pointermove', move); e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); window.addEventListener('keydown', key); window.addEventListener('wheel', wheel, { passive: true });
    return () => { e.removeEventListener('pointerdown', down); e.removeEventListener('pointermove', move); e.removeEventListener('pointerup', up); e.removeEventListener('pointercancel', up); window.removeEventListener('keydown', key); window.removeEventListener('wheel', wheel); };
  }, [go, put]);
  const around: number[] = []; for (let i = Math.max(0, cur - near); i <= Math.min(count - 1, cur + near); i++) around.push(i);
  return (
    <View ref={box} style={[{ flex: 1, overflow: 'hidden' }, { userSelect: 'none', touchAction: 'pan-y' } as object]}>
      <View ref={track} style={[{ flex: 1 }, { willChange: 'transform' } as object]}>{around.map((i) => <View key={i} style={{ position: 'absolute', top: 0, bottom: 0, left: -i * width, width }} aria-hidden={i !== cur}>{render(i, i === cur)}</View>)}</View>
    </View>
  );
}
