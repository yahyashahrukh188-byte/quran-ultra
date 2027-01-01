import type { Ear } from './voice';
type Heard = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> };
interface Recogniser { lang: string; interimResults: boolean; continuous: boolean; onresult: ((e: Heard) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void; abort: () => void }
const W = (typeof window === 'undefined' ? {} : window) as unknown as Record<string, new () => Recogniser>; const Recognition = W.SpeechRecognition ?? W.webkitSpeechRecognition; const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
export const canSpeak = !!synth; export const canHear = !!Recognition;
synth?.getVoices();
const langOf = (t: string) => (/[ٹڈڑںے]/.test(t) ? 'ur' : /[\u0600-\u06FF]{3}/.test(t) ? 'ar' : /^(en|fr|de|es|tr|id|ms|it|nl|pt)/.test(navigator.language) && !/\b(the|and|you|is|of)\b/i.test(t) ? navigator.language.slice(0, 2) : 'en');
const ODD = /albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo\b|fred|good news|grand|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox/i;
/** The most natural voice this device has for a language. */
function best(lang: string) {
  const score = (v: SpeechSynthesisVoice) => (/premium/i.test(v.name) ? 9 : /natural|neural/i.test(v.name) ? 8 : /enhanced/i.test(v.name) ? 7 : /siri/i.test(v.name) ? 6 : /google/i.test(v.name) ? 5 : /samantha|daniel|karen|moira|serena|majed|maged|laila/i.test(v.name) ? 4 : 1) + (/compact|espeak/i.test(v.voiceURI) ? -2 : 0) + (v.lang.replace('_', '-').toLowerCase() === navigator.language.toLowerCase() ? 0.5 : 0) + (v.default ? 0.2 : 0);
  return (synth?.getVoices() ?? []).filter((v) => v.lang.toLowerCase().startsWith(lang) && !ODD.test(v.name)).sort((a, b) => score(b) - score(a))[0];
}
let turn = 0; const kept: SpeechSynthesisUtterance[] = [];
/** Phones only let a page talk after a touch, so a silent word is said while the finger is down. */
export const ready = () => { if (!synth) return; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); };
export const hush = () => { turn++; kept.length = 0; synth?.cancel(); };
export function speak(parts: string[], onEnd: () => void) {
  if (!synth) return; hush(); const mine = turn;
  // Short pieces: browsers fall silent in the middle of a long one.
  const bits = parts.flatMap((p) => p.match(/[^.!?؟۔\n]+[.!?؟۔]*\s*/g) ?? []).flatMap((s) => (s.length > 220 ? s.match(/.{1,200}(?:[,;،]\s|\s|$)/g) ?? [s] : [s])).map((s) => s.trim()).filter((s) => /[\p{L}\p{N}]/u.test(s)); if (!bits.length) { onEnd(); return; }
  const whole = langOf(parts.join(' ')); bits.forEach((b, i) => { const lang = /[\u0600-\u06FF]{3}/.test(b) ? langOf(b) : whole; const u = new SpeechSynthesisUtterance(b); const v = best(lang); if (v) u.voice = v; u.lang = v?.lang ?? lang; u.rate = 0.97; const end = () => { if (i === bits.length - 1 && mine === turn) onEnd(); }; u.onend = end; u.onerror = end; kept.push(u); synth.speak(u); });
}
const WHY: Record<string, string> = { 'not-allowed': 'The microphone is blocked for this page. Allow it in your browser’s settings, then try again.', 'service-not-allowed': 'This browser does not allow talking here. Use the microphone on your keyboard instead.', 'audio-capture': 'No microphone was found.', network: 'Talking needs a connection. Try again, or type.', 'no-speech': 'Nothing was heard. Try again a little closer.' };
export function hear(on: { words: (t: string) => void; done: (t: string) => void; fail: (why: string) => void }): Ear {
  const r = new Recognition(); let text = ''; let over = false; r.lang = navigator.language || 'en-US'; r.interimResults = true; r.continuous = false;
  const finish = (f: () => void) => { if (!over) { over = true; f(); } };
  r.onresult = (e) => { text = Array.from(e.results, (x) => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); on.words(text); }; r.onerror = (e) => finish(() => (e.error === 'aborted' ? on.done('') : on.fail(WHY[e.error] ?? 'That could not be heard. Try again, or type.'))); r.onend = () => finish(() => on.done(text));
  try { r.start(); } catch { finish(() => on.fail('The microphone could not start. Try again.')); } return { stop: () => { try { r.stop(); } catch { /* already over */ } } };
}
