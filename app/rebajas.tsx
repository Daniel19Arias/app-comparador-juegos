import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StoreRow } from '../src/components/StoreRow';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { SalesSection } from '../src/components/SalesSection';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { formatMoney, spokenBestPrice } from '../src/features/money';
import { useCountry, useFeaturedDeals } from '../src/features/useStoredState';
import { normalizeTitle } from '../src/services/grouping';
import { STORE_NAMES } from '../src/theme/stores';
import { fonts, fontSize, useTheme } from '../src/theme/tokens';

/** «Rebajas»: próximos eventos oficiales de Steam y las ofertas con mayor descuento ahora mismo (-50 % o más). */
export default function Rebajas() {
  const { colors } = useTheme();
  const router = useRouter();
  const [country] = useCountry();
  const { deals } = useFeaturedDeals(country, 0);
  const big = (deals ?? []).filter((d) => d.discountPct >= 50);
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 64 + TAB_BAR_SPACE }]}>
      <ScreenHeader title="Rebajas de videojuegos" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel="Volver" />
      <View style={s.block}><SalesSection /></View>
      <Text accessibilityRole="header" aria-level={2} style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '700', marginTop: 28 }}>Con -50 % o más ahora</Text>
      {deals !== null && big.length === 0 ? (
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, marginTop: 12 }}>Ahora mismo no hay ofertas de ese tamaño.</Text>
      ) : (
        <View style={{ marginTop: 8 }}>
          {big.map((d, i) => (
            <StoreRow
              key={d.key}
              uri={d.imageUrl}
              title={d.title}
              subtitle={STORE_NAMES[d.store]}
              action={formatMoney(d.price, d.currency)}
              badge={`-${d.discountPct}%`}
              onPress={() => router.push({ pathname: '/juego/[key]', params: { key: normalizeTitle(d.title) } })}
              label={`${d.title}. ${spokenBestPrice(d.price, d.currency, STORE_NAMES[d.store], d.discountPct)}. Abre la ficha`}
              last={i === big.length - 1}
            />
          ))}
        </View>
      )}
      <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 18, marginTop: 20 }}>
        Los eventos son los oficiales de Steam. No hay un calendario público fiable de las demás tiendas, así que no lo inventamos.
      </Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING },
  block: { marginTop: 8 },
});
