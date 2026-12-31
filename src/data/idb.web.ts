/** A small store in the browser for things too large for its settings: recitations, timings and translations. */
let db: Promise<IDBDatabase> | null = null;
const open = () => (db ??= new Promise((yes, no) => { const r = indexedDB.open('quran-ultra', 1); r.onupgradeneeded = () => { r.result.createObjectStore('json'); r.result.createObjectStore('audio'); }; r.onsuccess = () => yes(r.result); r.onerror = () => { db = null; no(r.error ?? new Error('This browser will not store files.')); }; }));
type Store = 'json' | 'audio';
const run = async <T>(store: Store, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> => { const d = await open(); return new Promise((yes, no) => { const t = d.transaction(store, mode); const r = f(t.objectStore(store)); if (mode === 'readonly') r.onsuccess = () => yes(r.result as T); else t.oncomplete = () => yes(r.result as T); t.onerror = () => no(t.error); t.onabort = () => no(t.error ?? new Error('There is not enough space on this device.')); }); };
export const read = <T>(s: Store, k: string) => run<T | undefined>(s, 'readonly', (o) => o.get(k));
export const write = (s: Store, k: string, v: unknown) => run<void>(s, 'readwrite', (o) => o.put(v, k));
export const erase = (s: Store, k: string) => run<void>(s, 'readwrite', (o) => o.delete(k));
