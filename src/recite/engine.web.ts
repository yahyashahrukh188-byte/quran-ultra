import type { ReciteEngine } from './types';
export const reciteEngine: ReciteEngine = { available: false, start: async () => { throw new Error('Recitation checking runs in the phone and tablet app.'); } };
