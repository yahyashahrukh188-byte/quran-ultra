import type { ImageSourcePropType } from 'react-native';
/** Each background as a picture: dark, light, dark for wide screens, light for wide screens, then both for a tablet held upright. */
export const PICTURES: Record<number, ImageSourcePropType[]> = {
  1: [require('../../assets/scenes/night-d.jpg'), require('../../assets/scenes/night-l.jpg'), require('../../assets/scenes/night-dw.jpg'), require('../../assets/scenes/night-lw.jpg'), require('../../assets/scenes/night-dt.jpg'), require('../../assets/scenes/night-lt.jpg')],
  2: [require('../../assets/scenes/desert-d.jpg'), require('../../assets/scenes/desert-l.jpg'), require('../../assets/scenes/desert-dw.jpg'), require('../../assets/scenes/desert-lw.jpg'), require('../../assets/scenes/desert-dt.jpg'), require('../../assets/scenes/desert-lt.jpg')],
  3: [require('../../assets/scenes/aurora-d.jpg'), require('../../assets/scenes/aurora-l.jpg'), require('../../assets/scenes/aurora-dw.jpg'), require('../../assets/scenes/aurora-lw.jpg'), require('../../assets/scenes/aurora-dt.jpg'), require('../../assets/scenes/aurora-lt.jpg')],
  4: [require('../../assets/scenes/water-d.jpg'), require('../../assets/scenes/water-l.jpg'), require('../../assets/scenes/water-dw.jpg'), require('../../assets/scenes/water-lw.jpg'), require('../../assets/scenes/water-dt.jpg'), require('../../assets/scenes/water-lt.jpg')],
  5: [require('../../assets/scenes/marble-d.jpg'), require('../../assets/scenes/marble-l.jpg'), require('../../assets/scenes/marble-dw.jpg'), require('../../assets/scenes/marble-lw.jpg'), require('../../assets/scenes/marble-dt.jpg'), require('../../assets/scenes/marble-lt.jpg')],
  6: [require('../../assets/scenes/arches-d.jpg'), require('../../assets/scenes/arches-l.jpg'), require('../../assets/scenes/arches-dw.jpg'), require('../../assets/scenes/arches-lw.jpg'), require('../../assets/scenes/arches-dt.jpg'), require('../../assets/scenes/arches-lt.jpg')],
};
