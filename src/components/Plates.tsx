import { View, Text, Platform, StyleSheet } from 'react-native';
import { useTheme, fonts, fontSize, cutCorner } from '../theme/tokens';

// Scrim funcional: oscurece la parte baja de la portada para que placa y chip se lean sobre cualquier imagen.
const scrimStyle: object =
  Platform.OS === 'web'
    ? { backgroundImage: 'linear-gradient(to top, rgba(8,11,20,0.82), rgba(8,11,20,0))' }
    : { backgroundColor: 'rgba(8,11,20,0.45)' };

export function Scrim() {
  return <View pointerEvents="none" style={[s.scrim, scrimStyle]} />;
}

/** "-40%": amarillo porque significa ahorro. */
export function SavingTag({ pct }: { pct: number }) {
  const { colors } = useTheme();
  return (
    <View style={[s.saving, cutCorner, { backgroundColor: colors.signal }]}>
      <Text style={[s.savingText, { color: colors.onSignal, fontFamily: fonts.display }]}>-{pct}%</Text>
    </View>
  );
}

/** «Mínimo histórico»: amarillo porque es ahorro máximo. Arriba a la derecha de la portada. */
export function LowTag({ small = false, below = false }: { small?: boolean; below?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[s.low, below && s.lowBelow, cutCorner, { backgroundColor: colors.signal }]}>
      <Text style={[s.lowText, small && s.lowSmall, { color: colors.onSignal, fontFamily: fonts.display }]}>Mínimo histórico</Text>
    </View>
  );
}

/** Franja «Mínimo histórico»: bloque oscuro con flecha + amarillo, borde superior oscuro (contraste y relieve sin sombras). */
export function LowBand({ height, large = false }: { height: number; large?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[s.band, { height, backgroundColor: colors.signal, borderTopColor: colors.onSignal }]}>
      <View style={[s.bandArrow, { width: Math.round(height * 0.85), backgroundColor: colors.onSignal }]}>
        <Text style={{ color: colors.signal, fontFamily: fonts.display, fontSize: large ? fontSize.lg : fontSize.md, fontWeight: '700' }}>↓</Text>
      </View>
      <Text numberOfLines={1} style={[s.bandText, large && s.bandTextLarge, { color: colors.onSignal, fontFamily: fonts.display }]}>Mínimo histórico</Text>
    </View>
  );
}

/** Placa de precio sobre la portada. `label` es lo que lee el lector de pantalla. */
export function PricePlate({ text, label, narrow }: { text: string; label: string; narrow: boolean }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={label} style={[s.plate, cutCorner, { backgroundColor: colors.signal }]}>
      <Text style={[s.plateText, narrow && s.plateNarrow, { color: colors.onSignal, fontFamily: fonts.display }]}>{text}</Text>
    </View>
  );
}

/** "Gratis": placa neutra (superficie de contraste, no amarillo: el amarillo solo significa ahorro). */
export function FreePlate({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={label} style={[s.plate, s.freePlate, cutCorner, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
      <Text style={[s.freeText, { color: colors.text, fontFamily: fonts.display }]}>Gratis</Text>
    </View>
  );
}

export function StoreChip({ name, top }: { name: string; top: boolean }) {
  return (
    <View style={[s.storeChip, top && s.chipTop]}>
      <Text style={[s.storeChipText, { fontFamily: fonts.body }]}>{name}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  saving: { position: 'absolute', top: 8, left: 0, paddingLeft: 8, paddingRight: 12, paddingVertical: 2 },
  savingText: { fontSize: fontSize.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
  plate: { position: 'absolute', left: 0, bottom: 8, paddingLeft: 8, paddingRight: 16, paddingVertical: 4 },
  freePlate: { borderWidth: 1, borderLeftWidth: 0, paddingVertical: 2, paddingLeft: 8, paddingRight: 14 },
  freeText: { fontSize: fontSize.md, lineHeight: 22, fontWeight: '700' },
  plateText: { fontSize: fontSize.price, lineHeight: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  plateNarrow: { fontSize: 20, lineHeight: 26 },
  storeChip: {
    position: 'absolute', right: 8, bottom: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4,
    backgroundColor: 'rgba(8,11,20,0.78)',
  },
  low: { position: 'absolute', top: 8, right: 0, paddingLeft: 12, paddingRight: 10, paddingTop: 4, paddingBottom: 8 },
  band: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 2 },
  bandArrow: { height: '100%', alignItems: 'center', justifyContent: 'center' },
  bandText: { flex: 1, paddingHorizontal: 8, fontSize: fontSize.xs, fontWeight: '700', textTransform: 'uppercase' },
  bandTextLarge: { fontSize: fontSize.md, paddingHorizontal: 10, letterSpacing: 0.4 },
  lowBelow: { top: 36 },
  lowSmall: { fontSize: fontSize.xs },
  lowText: { fontSize: fontSize.md, fontWeight: '700', textTransform: 'uppercase' },
  chipTop: { bottom: 'auto', top: 8 },
  storeChipText: { color: '#E8ECF5', fontSize: fontSize.xs, fontWeight: '600' },
});
