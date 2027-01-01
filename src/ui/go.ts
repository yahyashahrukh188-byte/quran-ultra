/** Moving between pages. Phones animate this themselves; the web version is in go.web.ts. */
export { useRouter } from 'expo-router';
export const TURNS = false;
/** Makes a change on the same page melt in instead of jumping. */
export const soften = (change: () => void) => change();
export const settle = (_node: unknown, _dir: number) => {};
export const startTouch = () => {};
