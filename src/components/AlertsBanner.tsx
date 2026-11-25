import { View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import type { AlertHit } from '../features/alerts';
import { formatMoney, spokenMoney } from '../features/money';
import { STORE_NAMES } from '../theme/stores';
import type { StoreId } from '../stores/types';
import { useTheme, fonts, fontSize } from '../theme/tokens';

/** Avisos cumplidos: el juego ya está al precio objetivo o por debajo. */
export function AlertsBanner({ hits, onDismiss }: { hits: AlertHit[]; onDismiss: (key: string) => void }) {
  const { colors, radius } = useTheme();
  if (!hits.length) return null;
  return (
    <View style={s.wrap} accessibilityRole="alert">
      {hits.map((h) => (
        <View key={h.alert.key} style={[s.row, { borderColor: colors.signal, borderRadius: radius.plate }]}>
          <Pressable
            onPress={() => Linking.openURL(h.url)}
            accessibilityRole="link"
            accessibilityLabel={`${h.alert.title} ya está a ${spokenMoney(h.price, h.alert.currency)} en ${STORE_NAMES[h.store as StoreId] ?? h.store}. Abre la tienda`}
            style={s.main}
          >
            <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={1}>{h.alert.title}</Text>
            <Text style={[s.sub, { color: colors.signal, fontFamily: fonts.body }]}>
              {formatMoney(h.price, h.alert.currency)} en {STORE_NAMES[h.store as StoreId] ?? h.store} · tu objetivo {formatMoney(h.alert.target, h.alert.currency)}
            </Text>
          </Pressable>
          <Pressable onPress={() => onDismiss(h.alert.key)} accessibilityRole="button" accessibilityLabel={`Descartar el aviso de ${h.alert.title}`} style={s.close}>
            <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm }}>Descartar</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 8, marginBottom: 16 },
  row: { borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 12 },
  main: { flex: 1, minHeight: 48, justifyContent: 'center', paddingVertical: 6 },
  title: { fontSize: fontSize.md, fontWeight: '600' },
  sub: { fontSize: fontSize.xs, fontVariant: ['tabular-nums'] },
  close: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
});
