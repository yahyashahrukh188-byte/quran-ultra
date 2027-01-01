/** Asks another site for something. A busy or briefly lost site is asked again. One that never answers is given up on, and for the next minute it gets little patience, so what comes next is not held up too. */
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)); const silent = new Map<string, number>(); const hostOf = (u: string) => u.split('/')[2] ?? '';
export async function ask(url: string, o: RequestInit = {}, tries = 3, patience = 12000): Promise<Response> {
  const host = hostOf(url);
  for (let n = 1; ; n++) {
    const stop = new AbortController(); let late = false; const timer = setTimeout(() => { late = true; silent.set(host, Date.now()); stop.abort(); }, Date.now() - (silent.get(host) ?? 0) < 60000 ? Math.min(patience, 4000) : patience);
    try { const r = await fetch(url, { ...o, signal: stop.signal }); silent.delete(host); if (n >= tries || (r.status < 500 && r.status !== 429)) return r; }
    catch (e) { if (late || n >= tries || (globalThis.navigator as { onLine?: boolean } | undefined)?.onLine === false) throw e; }
    finally { clearTimeout(timer); }
    await wait(500 * 3 ** (n - 1));
  }
}
