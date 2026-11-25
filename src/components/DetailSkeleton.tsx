import { Animated, View, StyleSheet } from 'react-native';
import { useTheme } from '../theme/tokens';
import { usePulse } from './usePulse';

/** Esqueleto de la pantalla de juego: portada, título y tres filas de oferta. */
export function DetailSkeleton() {
  const { colors, radius } = useTheme();
  const opacity = usePulse();
  const block = { backgroundColor: colors.surfaceAlt };
  return (
    <Animated.View accessible accessibilityRole="progressbar" accessibilityLabel="Cargando el juego" accessibilityLiveRegion="polite" style={{ opacity }}>
      <View style={[s.cover, block, { borderRadius: radius.cover }]} />
      <View style={[block, { height: 28, width: '60%', borderRadius: radius.row, marginTop: 16 }]} />
      <View style={[block, { height: 44, borderRadius: radius.row, marginTop: 16 }]} />
      {[0, 1, 2].map((i) => (
        <View key={i} style={[block, { height: 56, borderRadius: radius.row, marginTop: 8 }]} />
      ))}
    </Animated.View>
  );
}

const s = StyleSheet.create({ cover: { width: '100%', aspectRatio: 460 / 215, marginTop: 8 } });
