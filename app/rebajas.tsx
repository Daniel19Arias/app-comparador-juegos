import { dealFichaKey } from '../src/features/dealVariants';
import { groupDeals } from '../src/features/deals';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StoreRow } from '../src/components/StoreRow';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { SalesSection } from '../src/components/SalesSection';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { formatMoney, spokenBestPrice } from '../src/features/money';
import { useCountry, useFeaturedDeals } from '../src/features/useStoredState';
import { STORE_NAMES } from '../src/theme/stores';
import { fonts, fontSize, useTheme, WEB_APP } from '../src/theme/tokens';
import { SalesPage } from '../src/web';

/** «Rebajas de Steam»: SOLO Steam: sus eventos oficiales y sus ofertas con -50 % o más. */
function AppRebajas() {
  const { colors } = useTheme();
  const router = useRouter();
  const [country] = useCountry();
  const { deals } = useFeaturedDeals(country, 0, 'steam');
  const big = groupDeals((deals ?? []).filter((d) => d.store === 'steam' && d.discountPct >= 50));
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 64 + TAB_BAR_SPACE }]}>
      <ScreenHeader title="Rebajas de Steam" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel="Volver" />
      <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, lineHeight: 20, marginTop: 8 }}>
        Esta página es solo de Steam. Las ofertas de las demás tiendas están en «Ofertas».
      </Text>
      <View style={s.block}><SalesSection /></View>
      <Text accessibilityRole="header" aria-level={2} style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '700', marginTop: 28 }}>Ofertas de Steam con -50 % o más</Text>
      {deals !== null && big.length === 0 ? (
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, marginTop: 12 }}>Ahora mismo no hay ofertas de Steam de ese tamaño.</Text>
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
              onPress={() => router.push({ pathname: '/juego/[key]', params: { key: dealFichaKey(d.title) } })}
              label={`${d.title}. ${spokenBestPrice(d.price, d.currency, STORE_NAMES[d.store], d.discountPct)}. Abre la ficha`}
              last={i === big.length - 1}
            />
          ))}
        </View>
      )}
      <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 18, marginTop: 20 }}>
        Fechas de los eventos publicadas por Steam.
      </Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING },
  block: { marginTop: 8 },
});

export default function Rebajas() {
  return WEB_APP ? <SalesPage /> : <AppRebajas />;
}
