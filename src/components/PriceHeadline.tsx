import { StyleSheet, Text, View } from 'react-native';
import { Gold } from './Gold';
import { useCountUp } from './useCountUp';
import { discountPercent } from '../features/filters';
import { formatMoney } from '../features/money';
import { STORE_NAMES } from '../theme/stores';
import type { GameResult } from '../services/grouping';
import { APPLE, fonts, fontSize, useTheme } from '../theme/tokens';

/** Mejor precio en grande (el protagonista de la ficha en iPhone): importe que sube, píldora de ahorro y tienda. */
export function PriceHeadline({ game }: { game: GameResult }) {
  const { colors } = useTheme();
  const best = game.best;
  const counted = useCountUp(best?.price ?? 0, 900);
  if (!APPLE || !best || best.price == null) return null;
  const saving = discountPercent(game);
  return (
    <View style={s.row} accessible accessibilityLabel={`Mejor precio ${formatMoney(best.price, best.currency)} en ${STORE_NAMES[best.store]}${saving ? `, ${saving} % menos` : ''}`}>
      <Text style={{ color: colors.text, fontFamily: fonts.display, fontSize: 44, lineHeight: 50, fontWeight: '800', letterSpacing: -1.2, fontVariant: ['tabular-nums'] }}>{formatMoney(counted, best.currency)}</Text>
      <View style={s.side}>
        {saving != null && (
          <View style={[s.pill, { backgroundColor: colors.signal }]}>
            <Gold radius={999} />
            <Text style={{ color: colors.onSignal, fontFamily: fonts.display, fontSize: fontSize.sm, fontWeight: '800' }}>-{saving}%</Text>
          </View>
        )}
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs }}>
          {best.regularPrice != null && best.regularPrice > best.price ? `${formatMoney(best.regularPrice, best.currency)} · ` : ''}{STORE_NAMES[best.store]}
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginTop: 6 },
  side: { gap: 4, alignItems: 'flex-start' },
  pill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
});
