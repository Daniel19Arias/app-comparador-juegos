import { dealFichaKey } from '../../src/features/dealVariants';
import { groupDeals } from '../../src/features/deals';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StoreRow } from '../../src/components/StoreRow';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../../src/components/GlassTabBar';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../../src/components/useGrid';
import { formatMoney, spokenBestPrice } from '../../src/features/money';
import { STORE_PAGES, STORE_PAGE_IDS, isStorePageId } from '../../src/features/storePages';
import { useCountry, useFeaturedDeals } from '../../src/features/useStoredState';
import { STORE_NAMES } from '../../src/theme/stores';
import { fonts, fontSize, useTheme, WEB_APP } from '../../src/theme/tokens';
import { NotFoundPage, StorePage } from '../../src/web';

/** Exportación estática: una página por tienda (`/tienda/steam`, …). */
export function generateStaticParams() {
  return STORE_PAGE_IDS.map((store) => ({ store }));
}

/** Página de una tienda: qué es, nuestras ofertas detectadas de ella y enlaces a comparar y al método. */
function AppStorePage() {
  const { colors } = useTheme();
  const router = useRouter();
  const { store: raw } = useLocalSearchParams<{ store: string }>();
  const id = String(raw ?? '');
  const [country] = useCountry();
  const { deals } = useFeaturedDeals(country, 0);
  const page = isStorePageId(id) ? STORE_PAGES[id] : undefined;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!page || !isStorePageId(id)) {
    return (
      <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={s.page}>
        <ScreenHeader title="Tienda no encontrada" onBack={back} backLabel="Volver" />
        <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>Esa tienda no está entre las que comparamos.</Text>
      </ScrollView>
    );
  }
  const mine = groupDeals((deals ?? []).filter((d) => d.store === id));
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 48 + TAB_BAR_SPACE }]}>
      <ScreenHeader title={`Ofertas en ${page.name}`} onBack={back} backLabel="Volver" />
      <Text style={[s.p, { color: colors.text, fontFamily: fonts.body }]}>{page.intro}</Text>
      <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>{page.note}</Text>

      <Text accessibilityRole="header" aria-level={2} style={[s.h2, { color: colors.text, fontFamily: fonts.display }]}>Ofertas detectadas en {page.name}</Text>
      {deals === null ? (
        <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>Cargando…</Text>
      ) : mine.length === 0 ? (
        <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>Ahora mismo no tenemos ofertas destacadas de {page.name}. Busca un juego en el inicio para comparar su precio en todas las tiendas.</Text>
      ) : (
        <View>
          {mine.map((d, i) => (
            <StoreRow
              key={d.key}
              uri={d.imageUrl}
              title={d.title}
              subtitle={STORE_NAMES[d.store]}
              action={formatMoney(d.price, d.currency)}
              badge={`-${d.discountPct}%`}
              onPress={() => router.push({ pathname: '/juego/[key]', params: { key: dealFichaKey(d.title) } })}
              label={`${d.title}. ${spokenBestPrice(d.price, d.currency, STORE_NAMES[d.store], d.discountPct)}. Abre la ficha`}
              last={i === mine.length - 1}
            />
          ))}
        </View>
      )}

      <Text accessibilityRole="header" aria-level={2} style={[s.h2, { color: colors.text, fontFamily: fonts.display }]}>Otras tiendas</Text>
      <View style={s.links}>
        {STORE_PAGE_IDS.filter((x) => x !== id).map((x) => (
          <Text key={x} accessibilityRole="link" onPress={() => router.push({ pathname: '/tienda/[store]', params: { store: x } })} style={[s.link, { color: colors.focus, fontFamily: fonts.body }]}>{STORE_PAGES[x]?.name}</Text>
        ))}
      </View>
      <Text accessibilityRole="link" onPress={() => router.push('/metodo')} style={[s.link, { color: colors.focus, fontFamily: fonts.body, marginTop: 16 }]}>Cómo comprobamos los precios</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING, paddingBottom: 48 },
  p: { fontSize: fontSize.md, lineHeight: 24, marginTop: 12 },
  h2: { fontSize: fontSize.lg, fontWeight: '700', marginTop: 28, marginBottom: 4 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 8 },
  link: { fontSize: fontSize.md, fontWeight: '600', paddingVertical: 8 },
});

export default function TiendaPage() {
  const { store } = useLocalSearchParams<{ store: string }>();
  if (!WEB_APP) return <AppStorePage />;
  return store && isStorePageId(store) ? <StorePage store={store} /> : <NotFoundPage />;
}
