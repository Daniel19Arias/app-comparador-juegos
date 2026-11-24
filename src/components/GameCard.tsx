import { View, Text, Pressable, Image, StyleSheet, Linking } from 'react-native';
import type { GameResult } from '../services/compare';
import type { Offer } from '../stores/types';
import { useTheme } from '../theme/tokens';
import { STORE_NAMES, STORE_COLORS } from '../theme/stores';

export { STORE_NAMES };

const formatPrice = (o: Offer) =>
  o.price == null ? 'No disponible' : `${o.price.toFixed(2)} ${o.currency}`;

const spokenPrice = (o: Offer) => {
  if (o.price == null) return 'precio no disponible';
  const n = o.price.toFixed(2).replace('.', ',');
  return o.currency === 'EUR' ? `${n} euros` : `${n} ${o.currency}`;
};

/** Ahorro % entre la oferta más cara y la mejor (solo misma moneda). null si no aplica. */
export function savingsPercent(game: GameResult): number | null {
  const best = game.best;
  if (!best || best.price == null) return null;
  const prices = game.offers
    .filter((o) => o.price != null && o.currency === best.currency)
    .map((o) => o.price as number);
  if (prices.length < 2) return null;
  const max = Math.max(...prices);
  if (max <= 0) return null;
  const pct = Math.round(((max - best.price) / max) * 100);
  return pct >= 5 ? pct : null;
}

function Cover({ game }: { game: GameResult }) {
  const { colors, radius } = useTheme();
  const box = { width: 56, height: 72, borderRadius: radius.sm };
  if (game.imageUrl) {
    return (
      <Image
        source={{ uri: game.imageUrl }}
        style={[box, { backgroundColor: colors.surfaceAlt }]}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
    );
  }
  return (
    <View style={[box, s.placeholder, { backgroundColor: colors.surfaceAlt }]}>
      <Text style={[s.initial, { color: colors.textMuted }]}>
        {game.title.trim().charAt(0).toUpperCase() || '?'}
      </Text>
    </View>
  );
}

export function GameCard({ game }: { game: GameResult }) {
  const { colors, spacing, radius } = useTheme();
  const saving = savingsPercent(game);

  return (
    <View
      style={[
        s.card,
        { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md },
      ]}
    >
      <View style={s.header}>
        <Cover game={game} />
        <View style={s.headerText}>
          <Text style={[s.title, { color: colors.text }]} numberOfLines={2}>
            {game.title}
          </Text>
          {game.best && (
            <View style={s.chips}>
              <View style={[s.chip, { backgroundColor: colors.bestBg }]}>
                <Text style={[s.chipText, { color: colors.best }]}>★ MEJOR PRECIO</Text>
              </View>
              {saving != null && (
                <View style={[s.chip, { backgroundColor: colors.bestBg }]}>
                  <Text style={[s.chipText, s.tabular, { color: colors.best }]}>-{saving}%</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </View>

      <View style={{ marginTop: spacing.sm }}>
        {game.offers.map((o) => {
          const isBest = o === game.best;
          const hasPrice = o.price != null;
          const rowStyle = [
            s.row,
            { borderRadius: radius.sm, paddingHorizontal: spacing.sm },
            isBest && { backgroundColor: colors.bestBg, borderLeftWidth: 3, borderLeftColor: colors.best },
          ];
          const content = (
            <>
              <View style={[s.badge, { backgroundColor: STORE_COLORS[o.store] }]}>
                <Text style={s.badgeText}>{STORE_NAMES[o.store]}</Text>
              </View>
              <View style={s.priceBox}>
                {isBest && <Text style={[s.star, { color: colors.best }]}>★</Text>}
                <Text
                  style={[
                    s.price,
                    s.tabular,
                    { color: hasPrice ? (isBest ? colors.best : colors.text) : colors.textMuted },
                    !hasPrice && s.priceMuted,
                  ]}
                >
                  {formatPrice(o)}
                </Text>
              </View>
            </>
          );
          const key = `${o.store}-${o.storeGameId}`;
          if (!hasPrice) {
            return (
              <View
                key={key}
                style={[rowStyle, { opacity: 0.6 }]}
                accessible
                accessibilityLabel={`${STORE_NAMES[o.store]}, precio no disponible`}
              >
                {content}
              </View>
            );
          }
          return (
            <Pressable
              key={key}
              style={({ pressed }) => [rowStyle, pressed && { backgroundColor: colors.surfaceAlt }]}
              onPress={() => Linking.openURL(o.url)}
              accessibilityRole="link"
              accessibilityLabel={`${STORE_NAMES[o.store]}, ${spokenPrice(o)}${isBest ? ', mejor precio' : ''}. Abre la tienda`}
            >
              {content}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, marginBottom: 12 },
  header: { flexDirection: 'row', gap: 12 },
  headerText: { flex: 1, justifyContent: 'center', gap: 8 },
  title: { fontSize: 17, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  chipText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 26, fontWeight: '800' },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  priceBox: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  star: { fontSize: 14, fontWeight: '800' },
  price: { fontSize: 16, fontWeight: '700' },
  priceMuted: { fontSize: 14, fontWeight: '500' },
  tabular: { fontVariant: ['tabular-nums'] },
});
