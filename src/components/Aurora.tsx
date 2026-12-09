import { StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { APPLE, useTheme } from '../theme/tokens';

/** Resplandor de color difuminado detrás de la cabecera (profundidad; solo iPhone). Va fijo, no se desplaza. */
export function Aurora() {
  const { isDark } = useTheme();
  if (!APPLE) return null;
  const a = isDark ? 0.34 : 0.2;
  return (
    <View pointerEvents="none" style={s.wrap}>
      <View style={[s.blob, { left: -90, top: -140, backgroundColor: `rgba(10,132,255,${a})` }]} />
      <View style={[s.blob, { right: -120, top: -60, width: 280, height: 280, backgroundColor: `rgba(191,90,242,${a * 0.8})` }]} />
      <View style={[s.blob, { left: 90, top: 80, width: 220, height: 220, backgroundColor: `rgba(255,214,10,${a * 0.35})` }]} />
      <BlurView intensity={isDark ? 90 : 80} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, height: 420, overflow: 'hidden' },
  blob: { position: 'absolute', width: 340, height: 340, borderRadius: 170 },
});
