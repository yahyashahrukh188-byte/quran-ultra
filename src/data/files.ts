import { Directory, File, Paths } from 'expo-file-system';

const dir = () => { const d = new Directory(Paths.document, 'library'); if (!d.exists) d.create({ intermediates: true, idempotent: true }); return d; };
const file = (key: string) => new File(dir(), `${key.replace(/[^a-z0-9-]/gi, '_')}.json`);

export async function getJSON<T>(key: string): Promise<T | null> {
  try { const f = file(key); return f.exists ? (JSON.parse(await f.text()) as T) : null; } catch { return null; }
}
export async function setJSON(key: string, value: unknown): Promise<void> {
  const f = file(key); if (!f.exists) f.create(); await f.write(JSON.stringify(value));
}
export async function remove(key: string): Promise<void> { const f = file(key); if (f.exists) f.delete(); }
