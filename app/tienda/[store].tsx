import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { DealList } from '../../src/components/DealList';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../../src/components/useGrid';
import { STORE_PAGES, STORE_PAGE_IDS, isStorePageId } from '../../src/features/storePages';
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
  return (
    <DealList
      key={id}
      store={id}
      empty={id === 'epic'
        ? 'Las ofertas de Epic Games no entran en esta lista: su tienda no permite revisarlas de forma automática. En la ficha de cada juego sí consultamos su precio en el momento.'
        : `Ahora mismo no tenemos ofertas de ${page.name}. Busca un juego en el inicio para comparar su precio en todas las tiendas.`}
      header={
        <>
          <ScreenHeader title={`Ofertas en ${page.name}`} onBack={back} backLabel="Volver" />
          <Text style={[s.p, { color: colors.text, fontFamily: fonts.body }]}>{page.intro}</Text>
          <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>{page.note}</Text>
        </>
      }
      footer={
        <>
          <Text accessibilityRole="header" aria-level={2} style={[s.h2, { color: colors.text, fontFamily: fonts.display }]}>Otras tiendas</Text>
          <View style={s.links}>
            {STORE_PAGE_IDS.filter((x) => x !== id).map((x) => (
              <Text key={x} accessibilityRole="link" onPress={() => router.push({ pathname: '/tienda/[store]', params: { store: x } })} style={[s.link, { color: colors.focus, fontFamily: fonts.body }]}>{STORE_PAGES[x]?.name}</Text>
            ))}
          </View>
          <Text accessibilityRole="link" onPress={() => router.push('/metodo')} style={[s.link, { color: colors.focus, fontFamily: fonts.body, marginTop: 16 }]}>Cómo comprobamos los precios</Text>
        </>
      }
    />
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
