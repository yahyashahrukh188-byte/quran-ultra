import { useRouter } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { usePlayer, toggle, stop } from '../audio/player';
import { findReciter as reciterById } from '../audio/catalogue';
import { SURAHS, refOf } from '../data/quran';
import { useTheme } from '../design/theme';
import { Glass, IconButton, T, Tap } from './kit';

export function MiniPlayer({ width }: { width?: number }) {
  const th = useTheme(); const router = useRouter();
  const surah = usePlayer((s) => s.surah); const ayah = usePlayer((s) => s.ayah); const playing = usePlayer((s) => s.playing); const loading = usePlayer((s) => s.loading); const reciter = usePlayer((s) => s.reciter); const error = usePlayer((s) => s.error);
  if (!surah) return null; const s = SURAHS[surah - 1];
  return (
    <Animated.View entering={FadeInDown.springify().damping(24)} exiting={FadeOutDown.duration(160)} style={{ width: width ?? '100%' }}>
      <Glass tint={th.dark && th.clear === 1 ? th.glass.replace(/[\d.]+\)$/, '0.93)') : undefined} radius={28}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16, height: 56 }}>
          <Tap style={{ flex: 1 }} onPress={() => router.push('/player')} accessibilityLabel={`Now playing ${s.name}, ${reciterById(reciter).name}. Open player`}>
            <T v="label" numberOfLines={1}>{s.name}{ayah !== null ? `, ayah ${refOf(ayah).ayah}` : ''}</T>
            <T v="meta" tone={error ? 'error' : 'soft'} numberOfLines={1}>{error ?? (loading ? 'Loading' : reciterById(reciter).name)}</T>
          </Tap>
          <IconButton name={playing ? 'pause' : 'play'} label={playing ? 'Pause' : 'Play'} onPress={toggle} />
          <IconButton name="close" label="Stop listening" size={17} color={th.soft} onPress={stop} />
        </View>
        <Hairline />
      </Glass>
    </Animated.View>
  );
}
function Hairline() { const th = useTheme(); const p = usePlayer((s) => (s.duration ? s.time / s.duration : 0)); return <View style={{ position: 'absolute', left: 0, bottom: 0, height: 2, width: `${Math.min(100, p * 100)}%`, backgroundColor: th.green }} />; }
