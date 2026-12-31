import { fetchPack, have, take } from './pack';
export type TajweedRule = { id: string; name: string; note: string; dark: string; light: string };
export const RULES: TajweedRule[] = [
  { id: 'ghunnah', name: 'Ghunnah', note: 'A nasal sound held for two counts on a doubled nūn or mīm.', dark: '#8FC29A', light: '#2F7443' },
  { id: 'idgham', name: 'Idghām with ghunnah', note: 'The nūn or tanwīn merges into the next letter with a nasal sound.', dark: '#7FB8C9', light: '#1F6B80' },
  { id: 'idghamNo', name: 'Idghām without ghunnah', note: 'The nūn or tanwīn merges fully into lām or rā.', dark: '#8E9BB8', light: '#4C5B80' },
  { id: 'ikhfa', name: 'Ikhfā', note: 'The nūn, tanwīn or mīm is softened, between clear and merged, with a nasal sound.', dark: '#C9A0C4', light: '#84427C' },
  { id: 'iqlab', name: 'Iqlāb', note: 'The nūn or tanwīn turns into a mīm before bā.', dark: '#A9B777', light: '#5D6B1E' },
  { id: 'qalqalah', name: 'Qalqalah', note: 'A slight bounce on ق ط ب ج د when they carry no vowel.', dark: '#86A8E0', light: '#2A57A6' },
  { id: 'maddLazim', name: 'Necessary madd', note: 'Held for six counts.', dark: '#E08A7A', light: '#A83020' },
  { id: 'maddMuttasil', name: 'Connected madd', note: 'A long vowel before hamzah in the same word, held for four or five counts.', dark: '#E0A070', light: '#9A4E12' },
  { id: 'maddMunfasil', name: 'Separated madd', note: 'A long vowel before hamzah in the next word, usually four or five counts.', dark: '#D9BE7C', light: '#7D5C0C' },
];
let spans: number[][] | null = null;
/** [start, end, rule] character ranges in the displayed text of the ayah. */
export function tajweedSpans(ayah: number): [number, number, number][] {
  if (!spans && !have('tajweed')) { void fetchPack('tajweed'); return []; } spans ??= take<{ spans: number[][] }>('tajweed').spans;
  const f = spans[ayah]; const out: [number, number, number][] = [];
  for (let i = 0; i < f.length; i += 3) out.push([f[i], f[i + 1], f[i + 2]]);
  return out;
}
