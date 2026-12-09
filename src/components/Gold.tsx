import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { APPLE } from '../theme/tokens';

/**
 * Relieve para superficies amarillas (estilo Apple): degradado de brillo arriba a sombra cálida abajo y borde de luz.
 * Se pone como hijo de la superficie amarilla (que ya tiene su color).
 */
export function Gold({ radius = 0 }: { radius?: number }) {
  if (!APPLE) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      <LinearGradient
        colors={['rgba(255,255,255,0.38)', 'rgba(255,255,255,0)', 'rgba(120,70,0,0.18)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', borderBottomColor: 'rgba(120,70,0,0.28)' }]} />
    </View>
  );
}

/** Sombra amarilla de resplandor bajo una superficie amarilla (va en el estilo del View que la contiene). */
export const goldGlow = APPLE
  ? { shadowColor: '#FFC800', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }
  : {};
