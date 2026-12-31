import type { Scene } from './sceneList';
type Rgb = [number, number, number];
/** Two or three soft lights behind the glass. Each part of the app has its own, so you always know where you are. */
const LIGHTS: Record<Exclude<Scene, 'auto'>, [Rgb, number, number, number, number][]> = {
  night: [[[64, 201, 158], 0.92, 0.02, 95, 0.34], [[96, 178, 236], 0.02, 0.34, 85, 0.26], [[255, 214, 140], 0.95, 0.80, 80, 0.24]],
  aurora: [[[72, 196, 190], 0.05, 0.02, 95, 0.36], [[128, 140, 245], 0.98, 0.36, 85, 0.24], [[64, 201, 158], 0.15, 0.92, 80, 0.20]],
  desert: [[[255, 190, 120], 0.95, 0.03, 95, 0.34], [[242, 148, 160], 0.02, 0.42, 80, 0.20], [[64, 201, 158], 0.90, 0.92, 80, 0.20]],
  arches: [[[164, 146, 245], 0.08, 0.03, 95, 0.28], [[96, 190, 240], 0.98, 0.40, 85, 0.26], [[64, 201, 158], 0.10, 0.92, 80, 0.22]],
  water: [[[96, 190, 240], 0.5, 0.05, 100, 0.34], [[64, 201, 158], 0.5, 0.95, 90, 0.26]],
  marble: [[[64, 201, 158], 0.95, 0.0, 85, 0.20], [[96, 178, 236], 0.0, 0.70, 85, 0.13]],
  light: [[[64, 201, 158], 0.9, 0.0, 85, 0.16]],
};
export const mist = (where: Exclude<Scene, 'auto'>, dark: boolean) => LIGHTS[where].map(([c, x, y, r, a]) => `radial-gradient(${r}% ${Math.round(r * 0.5)}% at ${x * 100}% ${y * 100}%, rgba(${c.join(',')},${(a * (dark ? 0.62 : 1)).toFixed(3)}), rgba(${c.join(',')},0))`).join(', ');
