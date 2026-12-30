import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
LoadSkiaWeb({ locateFile: (f) => `${globalThis.__B ?? "/"}${f}` }).then(() => require('expo-router/entry'));
