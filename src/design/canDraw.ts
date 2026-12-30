import { Platform } from 'react-native';
let known: boolean | null = null;
/** Some browsers have no graphics acceleration. The gold is decoration, so there the app simply goes without it. */
export function canDraw(): boolean {
  if (Platform.OS !== 'web') return true;
  if (known === null) { try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2') ?? c.getContext('webgl'); known = !!gl; (gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { known = false; } }
  return known;
}
