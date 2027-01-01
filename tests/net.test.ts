import { afterEach, expect, it, vi } from 'vitest';
import { ask } from '../src/data/net';
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
const say = (status: number) => new Response('x', { status });
it('asks a busy site again and returns its answer', async () => { vi.useFakeTimers(); const f = vi.fn().mockResolvedValueOnce(say(503)).mockRejectedValueOnce(new TypeError('lost')).mockResolvedValue(say(200)); vi.stubGlobal('fetch', f); const r = ask('https://a.test/x'); await vi.runAllTimersAsync(); expect((await r).status).toBe(200); expect(f).toHaveBeenCalledTimes(3); });
it('does not ask again when the answer is simply no', async () => { const f = vi.fn().mockResolvedValue(say(404)); vi.stubGlobal('fetch', f); expect((await ask('https://b.test/x')).status).toBe(404); expect(f).toHaveBeenCalledTimes(1); });
it('gives up on a site that never answers, and is quicker to do so the next time', async () => {
  vi.useFakeTimers(); vi.stubGlobal('fetch', (_: string, o: RequestInit) => new Promise((_ok, no) => o.signal!.addEventListener('abort', () => no(new Error('stopped')))));
  const time = async () => { const t = Date.now(); const r = ask('https://c.test/x').catch(() => Date.now() - t); await vi.runAllTimersAsync(); return r; }; expect(await time()).toBe(12000); expect(await time()).toBe(4000);
});
