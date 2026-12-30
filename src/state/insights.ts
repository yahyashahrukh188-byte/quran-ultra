import { addDays } from '../hifz/schedule';
/** Days in a row with some reading or listening. Today may still be empty without breaking it. */
export function streak(active: (d: string) => boolean, today: string) { let d = active(today) ? today : addDays(today, -1); let n = 0; while (active(d)) { n++; d = addDays(d, -1); } return n; }
export function best(days: string[]) { const set = new Set(days); let top = 0; for (const d of set) if (!set.has(addDays(d, -1))) { let n = 1; while (set.has(addDays(d, n))) n++; top = Math.max(top, n); } return top; }
