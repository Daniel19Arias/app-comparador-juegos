import { StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { formatMoney } from '../features/money';
import type { GameResult } from '../services/grouping';
import { fonts, useTheme } from '../theme/tokens';

/** Tres datos de un vistazo bajo la cabecera de la ficha (iPhone): cuánto ahorras, el mínimo registrado y en cuántas tiendas está. */
export function PriceStats({ game, lowest, lowestCurrency }: { game: GameResult; lowest: number | null; lowestCurrency: string | null }) {
  const { colors } = useTheme();
  const best = game.best;
  const saved = best && best.price != null && best.regularPrice != null && best.regularPrice > best.price ? best.regularPrice - best.price : null;
  const stores = new Set(game.offers.map((o) => o.store)).size;
  const tile = (symbol: 'arrow.down.circle.fill' | 'chart.line.downtrend.xyaxis' | 'cart.fill', glyph: string, color: string, value: string, label: string) => (
    <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={[s.tile, { backgroundColor: colors.surface }]}>
      <Icon symbol={symbol} glyph={glyph} size={18} color={color} />
      <Text numberOfLines={1} adjustsFontSizeToFit style={[s.value, { color: colors.text, fontFamily: fonts.display }]}>{value}</Text>
      <Text style={[s.label, { color: colors.textMuted, fontFamily: fonts.body }]}>{label}</Text>
    </View>
  );
  return (
    <View style={s.row}>
      {tile('arrow.down.circle.fill', '↓', '#34C759', saved != null && best ? formatMoney(saved, best.currency) : '—', 'Ahorras')}
      {tile('chart.line.downtrend.xyaxis', '↘', colors.focus, lowest != null && lowestCurrency ? formatMoney(lowest, lowestCurrency) : '—', 'Mínimo registrado')}
      {tile('cart.fill', '🛒', '#FF9F0A', String(stores), stores === 1 ? 'Tienda' : 'Tiendas')}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', gap: 2 },
  value: { fontSize: 20, lineHeight: 24, fontWeight: '800', maxWidth: '100%' },
  label: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
});
