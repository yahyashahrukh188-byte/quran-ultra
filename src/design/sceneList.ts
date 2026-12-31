export type Scene = 'auto' | 'light' | 'night' | 'desert' | 'aurora' | 'water' | 'marble' | 'arches';
/** Backgrounds, all drawn by the app itself. `auto` gives each part of the app its own. */
export const SCENES: { id: Scene; name: string; n: number }[] = [
  { id: 'auto', name: 'A mix', n: 0 }, { id: 'night', name: 'Night mosque', n: 1 }, { id: 'desert', name: 'Desert', n: 2 }, { id: 'aurora', name: 'Emerald sky', n: 3 },
  { id: 'water', name: 'Water', n: 4 }, { id: 'marble', name: 'Marble', n: 5 }, { id: 'arches', name: 'Arches', n: 6 }, { id: 'light', name: 'Soft light', n: 0 }];
export const sceneNumber = (chosen: Scene, here: Exclude<Scene, 'auto'>) => SCENES.find((s) => s.id === (chosen === 'auto' ? here : chosen))?.n ?? 0;
