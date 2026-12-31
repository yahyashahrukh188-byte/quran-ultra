/** The large files the app reads from. On phones they are part of the app; on the web each is fetched once, when first needed. */
const FILES = {
  quran: () => require('../../assets/data/quran.json'), layout: () => require('../../assets/data/layout.json'), semantic: () => require('../../assets/data/semantic.json'), roots: () => require('../../assets/data/roots.json'), tajweed: () => require('../../assets/data/tajweed.json'),
  'tr-hilali': () => require('../../assets/data/tr-hilali.json'), 'tr-sahih': () => require('../../assets/data/tr-sahih.json'), 'tr-pickthall': () => require('../../assets/data/tr-pickthall.json'), 'tr-yusufali': () => require('../../assets/data/tr-yusufali.json'), 'tr-translit': () => require('../../assets/data/tr-translit.json'),
};
export type PackName = keyof typeof FILES;
export const have = (_: PackName): boolean => true;
export const take = <T>(name: PackName): T => FILES[name]() as T;
export const fetchPack = async (_: PackName): Promise<void> => {};
