import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useEffect } from 'react';
import { usePremium } from '../account/premium';
import { useSettings } from '../state/settings';
import { usePlayer } from './player';
export const SOUNDS = [{ key: 'off', label: 'None' }, { key: 'rain', label: 'Rain' }, { key: 'stream', label: 'Stream' }, { key: 'wind', label: 'Wind' }, { key: 'fire', label: 'Fire' }, { key: 'night', label: 'Night' }] as const;
const FILES: Record<string, number> = { rain: require('../../assets/sounds/rain.mp3'), stream: require('../../assets/sounds/stream.mp3'), wind: require('../../assets/sounds/wind.mp3'), fire: require('../../assets/sounds/fire.mp3'), night: require('../../assets/sounds/night.mp3') };
let on: { key: string; p: AudioPlayer } | null = null;
/** A quiet sound beneath the recitation. It plays only while someone is reciting, and is always softer than the reciter. */
export function useNature() {
  const mine = usePremium(); const want = useSettings((s) => s.sound); const key = mine ? want : 'off'; const level = useSettings((s) => s.soundLevel); const playing = usePlayer((s) => s.playing || !!s.turn);
  useEffect(() => { if (key === 'off' || !FILES[key]) { on?.p.remove(); on = null; return; } if (on?.key !== key) { if (!playing) return; on?.p.remove(); on = { key, p: createAudioPlayer(FILES[key]) }; on.p.loop = true; } on.p.volume = Math.min(0.6, level); if (playing) on.p.play(); else on.p.pause(); }, [key, level, playing]);
}
