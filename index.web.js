import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
LoadSkiaWeb({ locateFile: (f) => `${globalThis.__B ?? `${process.env.EXPO_BASE_URL ?? ""}/`}${f}` }).then(() => require('expo-router/entry'));
