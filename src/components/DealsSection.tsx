import { useState } from 'react';
import { View, Text, Pressable, Image, ScrollView, StyleSheet, Linking, type PressableStateCallbackType } from 'react-native';
import type { Deal } from '../features/deals';
import { formatMoney, spokenBestPrice } from '../features/money';
import { useTheme, fonts, fontSize, focusRing, focusVisible } from '../theme/tokens';
import { STORE_NAMES } from '../theme/stores';
import { useGrid } from './useGrid';
import { Scrim, SavingTag, PricePlate, StoreChip } from './Plates';

type PressState = PressableStateCallbackType & { hovered?: boolean };

const MOBILE_CARD_WIDTH = 224;

function DealCard({ deal, width }: { deal: Deal; width: number }) {
  const { colors, radius } = useTheme();
  const [failed, setFailed] = useState(false);
  const [focused, setFocused] = useState(false);
  const showImage = !!deal.imageUrl && !failed;
  const store = STORE_NAMES[deal.store];
  const narrow = width < 240;
  return (
    <Pressable
      onPress={() => Linking.openURL(deal.url)}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`${deal.title}. ${spokenBestPrice(deal.price, deal.currency, store, deal.discountPct)}. Abre la tienda`}
      style={(st: PressState) => [
        { width, borderWidth: 1, borderRadius: radius.cover, borderColor: st.hovered || st.pressed || focused ? colors.focus : 'transparent' },
        focusRing(colors.focus, focused),
      ]}
    >
      <View style={[s.cover, { borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }]}>
        {showImage ? (
          <Image source={{ uri: deal.imageUrl }} style={s.fill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
        ) : (
          <View style={[s.fill, s.center]}>
            <Text style={{ color: colors.textMuted, fontFamily: fonts.display, fontSize: fontSize.xl, fontWeight: '700' }}>
              {deal.title.trim().charAt(0).toUpperCase() || '?'}
            </Text>
          </View>
        )}
        <Scrim />
        <SavingTag pct={deal.discountPct} />
        <PricePlate text={formatMoney(deal.price, deal.currency)} label={spokenBestPrice(deal.price, deal.currency, store, deal.discountPct)} narrow={narrow} />
        <StoreChip name={store} top={narrow} />
      </View>
      <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={2}>{deal.title}</Text>
    </Pressable>
  );
}

/** "Ofertas del momento": 1 fila con scroll horizontal en móvil, rejilla en pantallas anchas. */
export function DealsSection({ deals }: { deals: Deal[] }) {
  const { colors } = useTheme();
  const { width, numColumns, cellWidth, gap } = useGrid();
  if (deals.length === 0) return null;
  const grid = width >= 640;
  return (
    <View style={s.block}>
      <Text accessibilityRole="header" style={[s.sectionTitle, { color: colors.text, fontFamily: fonts.display }]}>Ofertas del momento</Text>
      {grid ? (
        <View style={[s.grid, { gap }]}>
          {deals.slice(0, numColumns).map((d) => <DealCard key={d.key} deal={d} width={cellWidth} />)}
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={[s.row, { gap }]}>
          {deals.map((d) => <DealCard key={d.key} deal={d} width={MOBILE_CARD_WIDTH} />)}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  block: { width: '100%', gap: 12 },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 },
  bleed: { marginHorizontal: -16 },
  row: { paddingHorizontal: 16 },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: fontSize.md, fontWeight: '600', lineHeight: 22, height: 44, marginTop: 8, paddingHorizontal: 4 },
});
