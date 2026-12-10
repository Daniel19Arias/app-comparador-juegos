import { View, Text, Pressable, Linking, StyleSheet } from 'react-native';
import { CoverArt } from './CoverArt';
import { savingsPercent } from '../features/filters';
import { formatMoney } from '../features/money';
import { STORE_NAMES } from '../theme/stores';
import { tapLight } from '../lib/haptics';
import type { GameResult } from '../services/grouping';
import { fonts, useTheme } from '../theme/tokens';

/** Cabecera de la ficha en iPhone, como la de una app en la App Store: miniatura, título, precio y «Comprar». */
export function AppHeader({ game, historicLow = false }: { game: GameResult; historicLow?: boolean }) {
  const { colors } = useTheme();
  const best = game.best;
  const priced = !!best && best.price != null;
  const saving = savingsPercent(game);
  const store = best ? STORE_NAMES[best.store] : '';
  return (
    <View style={s.wrap}>
      <View style={s.top}>
        <View style={[s.thumb, { backgroundColor: colors.surfaceAlt }, historicLow && { borderWidth: 2, borderColor: colors.signal }]}>
          <CoverArt uri={game.imageUrl} title={game.title} size="sm" label={false} />
        </View>
        <View style={s.info}>
          <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]} numberOfLines={3}>{game.title}</Text>
          {best && <Text style={[s.sub, { color: colors.textMuted, fontFamily: fonts.body }]}>{priced ? `Mejor precio en ${store}` : `En ${store}`}</Text>}
        </View>
      </View>
      {best && priced && (
        <View style={s.buyRow}>
          <View style={s.priceCol} accessible accessibilityLabel={`Mejor precio ${formatMoney(best.price as number, best.currency)} en ${store}${saving ? `, ${saving} % menos` : ''}`}>
            <View style={s.priceLine}>
              <Text style={[s.price, { color: colors.text, fontFamily: fonts.display }]}>{formatMoney(best.price as number, best.currency)}</Text>
              {saving != null && (
                <View style={[s.badge, { backgroundColor: colors.signal }]}>
                  <Text style={{ color: colors.onSignal, fontFamily: fonts.body, fontSize: 12, fontWeight: '800' }}>-{saving}%</Text>
                </View>
              )}
            </View>
            {best.regularPrice != null && best.regularPrice > (best.price as number) && (
              <Text style={[s.sub, { color: colors.textMuted, fontFamily: fonts.body, textDecorationLine: 'line-through' }]}>{formatMoney(best.regularPrice, best.currency)}</Text>
            )}
          </View>
          <Pressable
            onPress={() => { tapLight(); Linking.openURL(best.url); }}
            accessibilityRole="link"
            accessibilityLabel={`Ir a ${store} y comprar por ${formatMoney(best.price as number, best.currency)}`}
            style={({ pressed }) => [s.buy, { backgroundColor: colors.focus }, pressed && { opacity: 0.7 }]}
          >
            <Text style={{ color: '#FFFFFF', fontFamily: fonts.body, fontSize: 16, fontWeight: '800' }}>Comprar</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 16, marginTop: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 132, height: 62, borderRadius: 14, overflow: 'hidden' },
  info: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: 24, lineHeight: 28, fontWeight: '800', letterSpacing: -0.5 },
  sub: { fontSize: 14, lineHeight: 18 },
  buyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  priceCol: { flexShrink: 1 },
  priceLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  price: { fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 },
  buy: { minHeight: 44, minWidth: 116, paddingHorizontal: 24, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
