import { Platform } from 'react-native';
let known: boolean | null = null;
/**
 * Chrome and Android can bend the light behind an element with an SVG map. This draws the map once: still in the middle,
 * pulling inward near the rim, as a lens does. Safari ignores such a filter, so it gets blur and light alone.
 */
export function bends(): boolean {
  if (known !== null) return known; known = false;
  try {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !/Chrome\//.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches || !CSS.supports('backdrop-filter', 'url(#bend)')) return known;
    const n = 128; const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!; const d = g.createImageData(n, n); const f = (t: number) => { const e = Math.min(t, 1 - t) / 0.2; return e >= 1 ? 0 : (1 - e) ** 2 * (t < 0.5 ? 1 : -1); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d.data[i] = 128 + 127 * f((x + 0.5) / n); d.data[i + 1] = 128 + 127 * f((y + 0.5) / n); d.data[i + 2] = 128; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
    const box = document.createElement('div'); box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    box.innerHTML = `<svg width="0" height="0"><filter id="bend" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB" primitiveUnits="objectBoundingBox"><feImage href="${c.toDataURL()}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="0.09" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
    document.body.appendChild(box); known = true;
  } catch { known = false; } return known;
}
