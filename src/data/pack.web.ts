import type { PackName } from './pack';
const got = new Map<PackName, unknown>(); const going = new Map<PackName, Promise<void>>();
export const baseUrl = () => (globalThis as { __B?: string }).__B ?? `${process.env.EXPO_BASE_URL ?? ''}/`;
export const have = (name: PackName) => got.has(name);
/** Reads a file that has arrived. The Quran itself always has: the app does not start without it. */
export const take = <T>(name: PackName): T => { const v = got.get(name); if (v === undefined) throw new Error(`${name} has not loaded yet.`); return v as T; };
export function fetchPack(name: PackName): Promise<void> {
  if (got.has(name)) return Promise.resolve(); const now = going.get(name); if (now) return now;
  const run = (async () => { for (let n = 0; ; n++) { try { const r = await fetch(`${baseUrl()}data/${name}.json`); if (!r.ok) throw new Error(String(r.status)); got.set(name, await r.json()); return; } catch (e) { if (n >= 4) throw e; await new Promise((z) => setTimeout(z, 400 * 2 ** n)); } } })().finally(() => going.delete(name));
  going.set(name, run); return run;
}
