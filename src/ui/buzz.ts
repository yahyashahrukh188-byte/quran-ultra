import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useSettings } from '../state/settings';
const web = Platform.OS === 'web' && typeof navigator !== 'undefined';
/** Browsers on Android can vibrate a phone. Browsers on iPhone and iPad cannot: Apple does not allow it, so a soft sound stands in. */
export const canBuzz = !web || (typeof navigator.vibrate === 'function' && /Android/i.test(navigator.userAgent));
let ctx: AudioContext | null = null;
/** Browsers only let a page make a sound after a touch, so this is called when recitation starts. */
export function readyBuzz() { if (!web) return; try { ctx ??= new AudioContext(); void ctx.resume(); } catch { ctx = null; } }
/** Low enough to sound like a knock, with enough above it for the small speaker of a phone. */
function knock(at: number, loud: number) { if (!ctx) return; for (const [from, to, v, type] of [[340, 210, 1, 'triangle'], [680, 420, 0.35, 'sine']] as const) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + 0.1); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud * v, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.13); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + 0.14); } }
/** Up to iOS 26.4, a switch on a page tapped the finger when it turned. Newer iPhones do nothing here, and nothing is promised. */
function nudgeIphone(times: number) { if (!/iPhone/.test(navigator.userAgent)) return; for (let i = 0; i < times; i++) setTimeout(() => { try { const l = document.createElement('label'), x = document.createElement('input'); x.type = 'checkbox'; x.setAttribute('switch', ''); l.style.display = 'none'; l.ariaHidden = 'true'; l.append(x); document.head.append(l); l.click(); l.remove(); } catch { /* not this phone */ } }, i * 110); }
export const slipFeel = () => { const s = useSettings.getState(); return s.haptics ? s.slipFeel : 'off'; }; export const slipSound = () => useSettings.getState().slipSound ?? !canBuzz;
/** A mistake: felt clearly, without looking at the screen. Words passed over are felt as three, anything else as two. */
export function buzz(words = 1) {
  const feel = slipFeel(), many = words > 1;
  if (feel !== 'off') {
    if (!web) { if (feel === 'gentle') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); else { void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}); if (many) setTimeout(() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}), 420); } }
    else if (canBuzz) navigator.vibrate(feel === 'gentle' ? (many ? [45, 60, 45, 60, 45] : [55]) : many ? [150, 70, 150, 70, 150] : [170, 80, 170]); else nudgeIphone(feel === 'gentle' ? 1 : many ? 4 : 3);
  }
  if (slipSound() && ctx?.state === 'running') { const t = ctx.currentTime, loud = feel === 'gentle' ? 0.25 : 0.5; knock(t, loud); knock(t + 0.16, loud); if (many) knock(t + 0.32, loud); }
}
/** One light touch: a word was shown to you. */
export const whisper = () => { if (slipFeel() === 'off') return; if (!web) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); else if (canBuzz) navigator.vibrate(30); };

/** A soft bell. Two notes rising: your turn. One high note: that was right. */
function bell(hz: number, at: number, loud = 0.11) { if (!ctx) return; for (const [k, v] of [[1, 1], [2.01, 0.28], [3.02, 0.1]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz * k; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud * v, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.5 / k); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + 0.55); } }
const ring = (f: (t: number) => void) => { if (!web) { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); return; } if (!ctx) return; if (ctx.state === 'running') f(ctx.currentTime); else void ctx.resume().then(() => ctx && f(ctx.currentTime)).catch(() => {}); };
export const yourTurn = () => ring((t) => { bell(523, t); bell(784, t + 0.13); });
export const wellDone = () => ring((t) => bell(1047, t, 0.08));
/** A mistake put right: two quick light touches and a rising note. */
export const putRight = () => { if (web && canBuzz && slipFeel() !== 'off') navigator.vibrate([25, 50, 25]); ring((t) => { bell(784, t, 0.07); bell(1047, t + 0.09, 0.07); }); };
