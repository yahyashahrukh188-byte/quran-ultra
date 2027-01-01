/** Talking with the assistant uses the browser's own voices. The phone apps do not have it yet. */
export interface Ear { stop: () => void }
export const canSpeak = false; export const canHear = false;
export const ready = () => {};
export function speak(_parts: string[], _onEnd: () => void) {}
export const hush = () => {};
export function hear(_on: { words: (t: string) => void; done: (t: string) => void; fail: (why: string) => void }): Ear { return { stop: () => {} }; }
