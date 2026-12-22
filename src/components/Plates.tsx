import { View, Text, Platform, StyleSheet } from 'react-native';
import { APPLE, useTheme, fonts, fontSize, cutCorner } from '../theme/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { Glass } from './Glass';
import { Gold } from './Gold';

// Scrim funcional: oscurece la parte baja de la portada para que placa y chip se lean sobre cualquier imagen.
const scrimStyle: object =
  Platform.OS === 'web'
    ? { backgroundImage: 'linear-gradient(to top, rgba(0,0,0,0.78), rgba(0,0,0,0))' }
    : { backgroundColor: 'rgba(0,0,0,0.45)' };

export function Scrim() {
  if (Platform.OS === 'ios') {
    return <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.8)']} style={s.scrim} />;
  }
  return <View pointerEvents="none" style={[s.scrim, scrimStyle]} />;
}

/** "-40%": amarillo porque significa ahorro. */
export function SavingTag({ pct }: { pct: number }) {
  const { colors } = useTheme();
  return (
    <View style={[s.saving, cutCorner, { backgroundColor: colors.signal }]}>
      <Gold radius={APPLE ? 4 : 0} />
      <Text style={[s.savingText, { color: colors.onSignal, fontFamily: fonts.display }]}>-{pct}{'\u00A0'}%</Text>
    </View>
  );
}

/** «Mínimo registrado»: amarillo porque es ahorro máximo. Arriba a la derecha de la portada. */
export function LowTag({ small = false, below = false }: { small?: boolean; below?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[s.low, below && s.lowBelow, cutCorner, { backgroundColor: colors.signal }]}>
      <Gold />
      <Text style={[s.lowText, small && s.lowSmall, { color: colors.onSignal, fontFamily: fonts.display }]}>Mínimo registrado</Text>
    </View>
  );
}

/** Franja «Mínimo registrado»: bloque oscuro con flecha + amarillo, borde superior oscuro (contraste y relieve sin sombras). */
export function LowBand({ height, large = false }: { height: number; large?: boolean }) {
  const { colors } = useTheme();
  const size = large ? fontSize.md : fontSize.sm;
  return (
    <View style={[s.band, { height, backgroundColor: colors.signal }]}>
      <Gold />
      <Text style={{ color: colors.onSignal, fontFamily: fonts.display, fontSize: size, fontWeight: '800', paddingLeft: 12 }}>↓</Text>
      <Text numberOfLines={1} style={[s.bandText, { fontSize: size, color: colors.onSignal, fontFamily: fonts.display }]}>Mínimo registrado</Text>
    </View>
  );
}

/** Placa de precio sobre la portada. `label` es lo que lee el lector de pantalla. */
export function PricePlate({ text, label, narrow }: { text: string; label: string; narrow: boolean }) {
  return (
    <View accessible accessibilityLabel={label} style={s.plate}>
      <Text style={[s.plateText, narrow && s.plateNarrow, { fontFamily: fonts.display }]}>{text}</Text>
    </View>
  );
}

/** "Gratis": placa neutra (superficie de contraste, no amarillo: el amarillo solo significa ahorro). */
export function FreePlate({ label }: { label: string }) {
  return (
    <View accessible accessibilityLabel={label} style={s.plate}>
      <Text style={[s.plateText, { fontFamily: fonts.display }]}>Gratis</Text>
    </View>
  );
}

export function StoreChip({ name, top }: { name: string; top: boolean }) {
  if (APPLE) {
    return (
      <Glass intensity={35} style={[s.storeChip, s.chipGlass, top && s.chipTop]}>
        <Text style={[s.storeChipText, { fontFamily: fonts.body }]}>{name}</Text>
      </Glass>
    );
  }
  return (
    <View style={[s.storeChip, top && s.chipTop]}>
      <Text style={[s.storeChipText, { fontFamily: fonts.body }]}>{name}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  saving: { position: 'absolute', top: 8, left: 0, paddingLeft: 8, paddingRight: 12, paddingVertical: 2 },
  savingText: { fontSize: fontSize.md, fontWeight: '800', fontVariant: ['tabular-nums'] },
  plate: { position: 'absolute', left: 12, bottom: 10 },
  plateText: { color: '#FFFFFF', fontSize: fontSize.price, lineHeight: 30, fontWeight: '800', fontVariant: ['tabular-nums'] },
  plateNarrow: { fontSize: 20, lineHeight: 26 },
  storeChip: {
    position: 'absolute', right: 8, bottom: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  low: { position: 'absolute', top: 8, right: 0, paddingLeft: 12, paddingRight: 10, paddingTop: 4, paddingBottom: 8 },
  band: { flexDirection: 'row', alignItems: 'center' },
  bandText: { flex: 1, paddingHorizontal: 6, fontWeight: '800' },
  lowBelow: { top: 36 },
  lowSmall: { fontSize: fontSize.xs },
  lowText: { fontSize: fontSize.md, fontWeight: '700' },
  chipGlass: { backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 10, paddingHorizontal: 10 },
  chipTop: { bottom: 'auto', top: 8 },
  storeChipText: { color: '#F2F2F0', fontSize: fontSize.xs, fontWeight: '600' },
});
