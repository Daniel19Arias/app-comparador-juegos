import { StyleSheet, View } from 'react-native';
import { APPLE } from '../theme/tokens';

const TOP = [0.3, 0.22, 0.15, 0.09, 0.04];
const BOTTOM = [0.03, 0.07, 0.11, 0.15];

/**
 * Relieve para superficies amarillas (estilo Apple): brillo arriba, sombra abajo y borde de luz,
 * a base de capas sin módulos nativos. Se pone como hijo de la superficie amarilla (que ya tiene su color).
 */
export function Gold({ radius = 0 }: { radius?: number }) {
  if (!APPLE) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      <View style={s.top}>
        {TOP.map((a, i) => <View key={i} style={{ flex: 1, backgroundColor: `rgba(255,255,255,${a})` }} />)}
      </View>
      <View style={s.bottom}>
        {BOTTOM.map((a, i) => <View key={i} style={{ flex: 1, backgroundColor: `rgba(120,70,0,${a})` }} />)}
      </View>
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', borderBottomColor: 'rgba(120,70,0,0.28)' }]} />
    </View>
  );
}

/** Sombra amarilla de resplandor bajo una superficie amarilla (va en el estilo del View que la contiene). */
export const goldGlow = APPLE
  ? { shadowColor: '#FFC800', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }
  : {};

const s = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, height: '50%' },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '45%' },
});
