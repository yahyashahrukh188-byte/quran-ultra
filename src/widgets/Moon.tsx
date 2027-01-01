import { memo } from 'react';
import { Image, View } from 'react-native';
export interface MoonLook { size: number; age: number; texture?: number; bright?: number; dark?: number; tilt?: number; glow?: number; tint?: string; drawn?: boolean }
const STRIP = require('../../assets/prayer/moon.png') as number;
/** Phones use the ready pictures: NASA's Moon, lit for each of thirty nights. */
export const Moon = memo(function Moon({ size, age, tilt = 0 }: MoonLook) { const day = Math.min(29, Math.max(0, Math.round(age * 29.53) % 30)); return <View style={{ width: size, height: size, overflow: 'hidden', transform: [{ rotate: `${age < 0.5 ? tilt : -tilt}deg` }] }}><Image source={STRIP} fadeDuration={0} style={{ position: 'absolute', left: -day * size, top: 0, width: size * 30, height: size }} /></View>; });
