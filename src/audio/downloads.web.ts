import { create } from 'zustand';
interface D { done: Record<string, number>; progress: Record<string, number>; failed: Record<string, string> }
export const useDownloads = create<D>()(() => ({ done: {}, progress: {}, failed: {} }));
export const keyFor = (reciter: string, surah: number) => `${reciter}/${surah}`;
export const localUri = (_r: string, _s: number, _a: number): string | null => null;
export async function downloadSurah(reciter: string, surah: number) { useDownloads.setState((s) => ({ failed: { ...s.failed, [keyFor(reciter, surah)]: 'Downloads are kept in the phone and tablet app.' } })); }
export function deleteSurah(_r: string, _s: number) {}
export const localSurah = (_r: string, _s: number): string | null => null;
