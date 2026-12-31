import { erase, read, write } from './idb.web';
const memory = new Map<string, unknown>();
export async function getJSON<T>(key: string): Promise<T | null> { if (memory.has(key)) return memory.get(key) as T; try { const v = await read<T>('json', key); if (v !== undefined) memory.set(key, v); return v ?? null; } catch { return null; } }
export async function setJSON(key: string, value: unknown): Promise<void> { memory.set(key, value); try { await write('json', key, value); } catch { /* kept until the page closes */ } }
export async function remove(key: string): Promise<void> { memory.delete(key); try { await erase('json', key); } catch { /* nothing was stored */ } }
