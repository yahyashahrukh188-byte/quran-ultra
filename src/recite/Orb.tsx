import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../design/theme';
/** The gold circle that swells with the voice. */
export function Orb({ level }: { level: SharedValue<number> }) { const th = useTheme(); const a = useAnimatedStyle(() => ({ transform: [{ scale: 1 + level.value * 0.55 }], opacity: 0.22 })); return <><Animated.View style={[{ position: 'absolute', width: 64, height: 64, borderRadius: 32, backgroundColor: th.gold }, a]} /><View style={{ position: 'absolute', width: 64, height: 64, borderRadius: 32, backgroundColor: th.gold }} /></>; }
