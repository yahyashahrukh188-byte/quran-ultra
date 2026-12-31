export type Scene = 'auto' | 'mix' | 'light' | 'night' | 'desert' | 'aurora' | 'water' | 'marble' | 'arches' | 'plain';
/** Backgrounds, all drawn by the app itself. `mix` gives each part of the app its own, and as a design's choice `auto` is the sky outside. */
export const SCENES: { id: Scene; name: string; n: number }[] = [
  { id: 'auto', name: 'Everyday', n: 0 }, { id: 'mix', name: 'A mix', n: 0 }, { id: 'night', name: 'Night mosque', n: 1 }, { id: 'desert', name: 'Desert', n: 2 }, { id: 'aurora', name: 'Emerald sky', n: 3 },
  { id: 'water', name: 'Water', n: 4 }, { id: 'marble', name: 'Marble', n: 5 }, { id: 'arches', name: 'Arches', n: 6 }, { id: 'light', name: 'Soft light', n: 0 }, { id: 'plain', name: 'Plain', n: 0 }];
/** Someone's own choice comes first, then the design's, then what the page suggests. */
export const chosenScene = (mine: Scene, design: Scene, studio = false): Scene => (studio || mine === 'auto' ? design : mine);
export const sceneNumber = (chosen: Scene, here: Exclude<Scene, 'auto' | 'mix'>) => SCENES.find((s) => s.id === (chosen === 'auto' || chosen === 'mix' ? here : chosen))?.n ?? 0;
