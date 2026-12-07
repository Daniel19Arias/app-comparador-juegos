import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Linking, type PressableStateCallbackType } from 'react-native';
import type { Deal } from '../features/deals';
import { formatMoney, spokenBestPrice } from '../features/money';
import { CoverArt } from './CoverArt';
import { useTheme, fonts, fontSize, focusRing, focusVisible } from '../theme/tokens';
import { STORE_NAMES } from '../theme/stores';
import { useGrid } from './useGrid';
import { Scrim, SavingTag, PricePlate, StoreChip } from './Plates';

type PressState = PressableStateCallbackType & { hovered?: boolean };

function DealCard({ deal, width }: { deal: Deal; width: number }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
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
        <CoverArt uri={deal.imageUrl} title={deal.title} size="md" label={false} />
        <Scrim />
        <SavingTag pct={deal.discountPct} />
        <PricePlate text={formatMoney(deal.price, deal.currency)} label={spokenBestPrice(deal.price, deal.currency, store, deal.discountPct)} narrow={narrow} />
        <StoreChip name={store} top={narrow} />
      </View>
      <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={2}>{deal.title}</Text>
    </Pressable>
  );
}

/** Portada grande de la mejor oferta: precio y descuento bien visibles. */
function DealHero({ deal }: { deal: Deal }) {
  const { colors, radius } = useTheme();
  const { width } = useGrid();
  const [focused, setFocused] = useState(false);
  const store = STORE_NAMES[deal.store];
  const wide = width >= 640;
  return (
    <Pressable
      onPress={() => Linking.openURL(deal.url)}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`Mejor oferta: ${deal.title}. ${spokenBestPrice(deal.price, deal.currency, store, deal.discountPct)}. Abre la tienda`}
      style={(st: PressState) => [
        { width: '100%', borderWidth: 1, borderRadius: radius.cover, borderColor: st.hovered || st.pressed || focused ? colors.focus : 'transparent' },
        focusRing(colors.focus, focused),
      ]}
    >
      <View style={[s.heroCover, { aspectRatio: wide ? 16 / 5 : 16 / 10, borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }]}>
        <CoverArt uri={deal.imageUrl} title={deal.title} size="lg" label={false} />
        <Scrim />
        <SavingTag pct={deal.discountPct} />
        <View style={s.heroText} pointerEvents="none">
          <Text style={[s.heroTitle, { fontFamily: fonts.display, fontSize: wide ? fontSize.xl : fontSize.lg }]} numberOfLines={2}>{deal.title}</Text>
          <Text style={[s.heroPrice, { fontFamily: fonts.display, fontSize: wide ? fontSize.xl : fontSize.lg }]}>
            {formatMoney(deal.price, deal.currency)}
            {deal.regularPrice != null && <Text style={s.heroRegular}>{'  '}{formatMoney(deal.regularPrice, deal.currency)}</Text>}
          </Text>
        </View>
        <StoreChip name={store} top={false} />
      </View>
    </Pressable>
  );
}

/** Chip de filtro por tienda: texto, sin cajas de color. */
function StoreFilter({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`Ofertas de ${label}`}
      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderRadius: radius.row, borderColor: active ? colors.text : colors.border }}
    >
      <Text style={{ color: active ? colors.text : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: active ? '700' : '400' }}>{label}</Text>
    </Pressable>
  );
}

const FIRST_PAGE = 8;

/** Inicio: mejor oferta en grande, filtro por tienda y rejilla de ofertas con el descuento a la vista. */
export function DealsSection({ deals }: { deals: Deal[] }) {
  const { colors } = useTheme();
  const { cellWidth, gap } = useGrid();
  const [store, setStore] = useState<string>('all');
  const [all, setAll] = useState(false);
  if (deals.length === 0) return null;
  const hero = deals.find((d) => d.imageUrl) ?? deals[0];
  const stores = [...new Set(deals.map((d) => d.store))];
  const filtered = deals.filter((d) => d !== hero && (store === 'all' || d.store === store));
  const shown = all ? filtered : filtered.slice(0, FIRST_PAGE);
  return (
    <View style={s.block}>
      <Text accessibilityRole="header" style={[s.sectionTitle, { color: colors.text, fontFamily: fonts.display }]}>Mejores ofertas</Text>
      {(store === 'all' || hero.store === store) && <DealHero deal={hero} />}
      {stores.length > 1 && (
        <View style={s.chips}>
          <StoreFilter label="Todas" active={store === 'all'} onPress={() => { setStore('all'); setAll(false); }} />
          {stores.map((id) => (
            <StoreFilter key={id} label={STORE_NAMES[id]} active={store === id} onPress={() => { setStore(id); setAll(false); }} />
          ))}
        </View>
      )}
      <View style={[s.grid, { gap }]}>
        {shown.map((d) => <DealCard key={d.key} deal={d} width={cellWidth} />)}
      </View>
      {filtered.length > shown.length && (
        <Pressable onPress={() => setAll(true)} accessibilityRole="button" accessibilityLabel={`Ver ${filtered.length - shown.length} ofertas más`} style={s.more}>
          <Text style={{ color: colors.focus, textDecorationLine: 'underline', fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Ver {filtered.length - shown.length} más</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  block: { width: '100%', gap: 12 },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  more: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  heroCover: { width: '100%', overflow: 'hidden' },
  heroText: { position: 'absolute', left: 12, right: 12, bottom: 12, gap: 4 },
  heroTitle: { color: '#FFFFFF', fontWeight: '800' },
  heroPrice: { color: '#FFFFFF', fontWeight: '800', fontVariant: ['tabular-nums'] },
  heroRegular: { fontSize: fontSize.sm, fontWeight: '400', textDecorationLine: 'line-through', opacity: 0.8 },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: fontSize.md, fontWeight: '600', lineHeight: 22, height: 44, marginTop: 8, paddingHorizontal: 4 },
});
