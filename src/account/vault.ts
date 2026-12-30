import * as SecureStore from 'expo-secure-store';
/** Keeps the sign-in in the phone's secure store, in pieces, because one entry there may be too small for it. */
const SIZE = 1800; const k = (key: string, n: number | string) => `${key.replace(/[^\w.-]/g, '_')}.${n}`;
export const vault = {
  async getItem(key: string) { const n = Number(await SecureStore.getItemAsync(k(key, 'n'))); if (!n) return null; const parts = await Promise.all(Array.from({ length: n }, (_, i) => SecureStore.getItemAsync(k(key, i)))); return parts.some((p) => p === null) ? null : parts.join(''); },
  async setItem(key: string, value: string) { const n = Math.ceil(value.length / SIZE); for (let i = 0; i < n; i++) await SecureStore.setItemAsync(k(key, i), value.slice(i * SIZE, (i + 1) * SIZE)); await SecureStore.setItemAsync(k(key, 'n'), String(n)); },
  async removeItem(key: string) { const n = Number(await SecureStore.getItemAsync(k(key, 'n'))) || 0; for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(k(key, i)); await SecureStore.deleteItemAsync(k(key, 'n')); },
};
