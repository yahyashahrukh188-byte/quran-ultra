const memory = new Map<string, string>();
export async function getJSON<T>(key: string): Promise<T | null> { const v = memory.get(key); return v ? (JSON.parse(v) as T) : null; }
export async function setJSON(key: string, value: unknown): Promise<void> { memory.set(key, JSON.stringify(value)); }
export async function remove(key: string): Promise<void> { memory.delete(key); }
