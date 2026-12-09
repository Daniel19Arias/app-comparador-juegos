import { StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { APPLE, useTheme } from '../theme/tokens';

/** Resplandor de color difuminado detrás de la cabecera (profundidad; solo iPhone). Va fijo, no se desplaza. */
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
const HEIGHT = 420;
const BANDS = 18;
const BAND_H = 12;

export function Aurora() {
  const { isDark, colors } = useTheme();
  if (!APPLE) return null;
  const a = isDark ? 0.34 : 0.2;
  return (
    <View pointerEvents="none" style={s.wrap}>
      <View style={[s.blob, { left: -90, top: -140, backgroundColor: `rgba(10,132,255,${a})` }]} />
      <View style={[s.blob, { right: -120, top: -60, width: 280, height: 280, backgroundColor: `rgba(191,90,242,${a * 0.8})` }]} />
      <View style={[s.blob, { left: 90, top: 80, width: 220, height: 220, backgroundColor: `rgba(255,214,10,${a * 0.35})` }]} />
      <BlurView intensity={isDark ? 90 : 80} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      {/* Desvanecido hacia el fondo (sin módulo de degradados): bandas con opacidad creciente. */}
      {Array.from({ length: BANDS }, (_, i) => (
        <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT - (BANDS - i) * BAND_H, height: BAND_H + 1, backgroundColor: `rgba(${rgb(colors.bg)},${((i + 1) / BANDS) ** 1.4})` }} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, height: HEIGHT, overflow: 'hidden' },
  blob: { position: 'absolute', width: 340, height: 340, borderRadius: 170 },
});
