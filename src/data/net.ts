/** Asks another site for something. A site that never answers is given up on, and a busy or briefly lost one is asked again. */
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function ask(url: string, o: RequestInit = {}, tries = 3, patience = 12000): Promise<Response> {
  for (let n = 1; ; n++) {
    const stop = new AbortController(); const timer = setTimeout(() => stop.abort(), patience);
    try { const r = await fetch(url, { ...o, signal: stop.signal }); if (n >= tries || (r.status < 500 && r.status !== 429)) return r; }
    catch (e) { if (n >= tries || (globalThis.navigator as { onLine?: boolean } | undefined)?.onLine === false) throw e; }
    finally { clearTimeout(timer); }
    await wait(500 * 3 ** (n - 1));
  }
}
