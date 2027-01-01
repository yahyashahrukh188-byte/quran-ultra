import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useSettings } from '../state/settings';
const web = Platform.OS === 'web' && typeof navigator !== 'undefined';
/** Browsers on Android can vibrate a phone. Browsers on iPhone and iPad cannot: Apple does not allow it, so a soft sound stands in. */
export const canBuzz = !web || (typeof navigator.vibrate === 'function' && /Android/i.test(navigator.userAgent));
let ctx: AudioContext | null = null;
/** Browsers only let a page make a sound after a touch, so this is called when recitation starts. */
export function readyBuzz() { if (!web) return; try { ctx ??= new AudioContext(); void ctx.resume(); } catch { ctx = null; } }
function knock(at: number) { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(190, at); o.frequency.exponentialRampToValueAtTime(110, at + 0.09); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.32, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + 0.12); }
/** A mistake: felt clearly, without looking at the screen. */
export function buzz() {
  if (!useSettings.getState().haptics) return;
  if (!web) { void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}); return; }
  if (canBuzz) { navigator.vibrate([90, 60, 90]); return; }
  if (ctx?.state === 'running') { knock(ctx.currentTime); knock(ctx.currentTime + 0.15); }
}

/** A soft bell. Two notes rising: your turn. One high note: that was right. */
function bell(hz: number, at: number, loud = 0.11) { if (!ctx) return; for (const [k, v] of [[1, 1], [2.01, 0.28], [3.02, 0.1]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz * k; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud * v, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.5 / k); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + 0.55); } }
const ring = (f: (t: number) => void) => { if (!web) { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); return; } if (!ctx) return; if (ctx.state === 'running') f(ctx.currentTime); else void ctx.resume().then(() => ctx && f(ctx.currentTime)).catch(() => {}); };
export const yourTurn = () => ring((t) => { bell(523, t); bell(784, t + 0.13); });
export const wellDone = () => ring((t) => bell(1047, t, 0.08));
