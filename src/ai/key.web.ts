let k: string | null = null; // memory only: a browser has no keychain
export const readKey = async () => k; export const saveKey = async (v: string) => { k = v.trim(); }; export const clearKey = async () => { k = null; };
