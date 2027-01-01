/** The listener only reports. Deciding what counts as a mistake is done on the page, so none of that is carried here. */
export type { Slip } from './judge';
export const MEMORY = new Set<string>(); export const possible = () => false; export const reach = () => 1; export const sense = () => null; export const verdict = () => 'clear' as const;
