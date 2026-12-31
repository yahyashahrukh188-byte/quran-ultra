export type Scene = 'auto' | 'light' | 'night' | 'desert' | 'aurora' | 'water' | 'marble' | 'arches' | 'plain';
/** Backgrounds, all drawn by the app itself. `auto` is the sky outside, following the prayer times. */
export const SCENES: { id: Scene; name: string; n: number }[] = [
  { id: 'auto', name: 'Live sky', n: 0 }, { id: 'night', name: 'Night desert', n: 1 }, { id: 'desert', name: 'Dusk', n: 2 }, { id: 'aurora', name: 'Emerald sky', n: 3 },
  { id: 'water', name: 'Water', n: 4 }, { id: 'marble', name: 'Marble', n: 5 }, { id: 'arches', name: 'Arches', n: 6 }, { id: 'light', name: 'Soft light', n: 0 }, { id: 'plain', name: 'Plain', n: 0 }];
/** Someone's own choice comes first, then the design's, then what the page suggests. */
export const chosenScene = (mine: Scene, design: Scene, studio = false): Scene => (studio || mine === 'auto' ? design : mine);
export const sceneNumber = (chosen: Scene, here: Exclude<Scene, 'auto'>) => SCENES.find((s) => s.id === (chosen === 'auto' ? here : chosen))?.n ?? 0;
