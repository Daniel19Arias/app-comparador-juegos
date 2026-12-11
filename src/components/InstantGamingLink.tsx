import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { instantGamingSearchUrl } from '../features/affiliate';
import { tapLight } from '../lib/haptics';
import { APPLE, fonts, fontSize, useTheme } from '../theme/tokens';

/** Acceso directo a la búsqueda en Instant Gaming (tienda de claves, enlace de afiliado). No muestra precios suyos. */
export function InstantGamingLink({ title }: { title: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => { tapLight(); void Linking.openURL(instantGamingSearchUrl(title)); }}
      accessibilityRole="link"
      accessibilityLabel={`Buscar ${title} en Instant Gaming, tienda de reventa de claves, enlace de afiliado`}
      style={({ pressed }) => [s.row, { borderTopColor: colors.border }, pressed && { opacity: 0.7 }]}
    >
      <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '600', textDecorationLine: APPLE ? 'none' : 'underline' }}>Buscar en Instant Gaming ↗</Text>
      <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, marginTop: 2 }}>Reventa de claves · enlace de afiliado: puede darnos una comisión sin coste para ti. No muestra sus precios.</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { minHeight: 44, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 4, justifyContent: 'center' },
});
