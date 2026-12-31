import { createJSONStorage } from 'zustand/middleware';
// Asks the browser not to clear what is kept here when it tidies up.
try { void navigator.storage?.persist?.().catch(() => {}); } catch { /* not offered */ }
export const storage = createJSONStorage(() => localStorage);
