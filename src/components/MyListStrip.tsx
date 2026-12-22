import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, fonts, fontSize, APPLE } from '../theme/tokens';

/** Acceso a favoritos y avisos desde el inicio. Sin cuenta: todo queda en el dispositivo. Con favoritos dice cuántos; sin ellos, para qué sirven. */
export function MyListStrip({ count, onOpen }: { count: number; onOpen: () => void }) {
  const { colors, radius } = useTheme();
  const title = count > 0 ? `Tus favoritos (${count})` : 'Guarda juegos y recibe avisos';
  const sub = count > 0
    ? 'Mira su mejor precio y tus avisos de bajada.'
    : 'Marca un juego como favorito y fija un precio: te avisamos al abrir la app. Sin cuenta.';
  return (
    <Pressable onPress={onOpen} accessibilityRole="link" accessibilityLabel={count > 0 ? `Ver mis ${count} favoritos y avisos` : 'Ver favoritos y avisos de precio'} style={[s.box, { backgroundColor: colors.surface, borderRadius: APPLE ? 16 : radius.plate }]}>
      <View style={s.text}>
        <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, lineHeight: 20 }}>{sub}</Text>
      </View>
      <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>Ver mi lista ›</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  box: { minHeight: 64, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, gap: 2 },
});
