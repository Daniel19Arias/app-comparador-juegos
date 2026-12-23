import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DealList } from '../src/components/DealList';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { STORE_PAGES, STORE_PAGE_IDS } from '../src/features/storePages';
import { fonts, fontSize, useTheme, WEB_APP } from '../src/theme/tokens';
import { DealsPage } from '../src/web';

/** «Ver todo» de las mejores ofertas: todas las vigentes, con buscador, orden y tiendas. */
function AppOfertas() {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <DealList
      empty="Ahora mismo no hay ofertas."
      header={<ScreenHeader title="Mejores ofertas" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel="Volver" />}
      footer={
        <>
          <Pressable onPress={() => router.push('/rebajas')} accessibilityRole="link" accessibilityLabel="Ver las rebajas de Steam y sus fechas" style={[s.chip, { backgroundColor: colors.surface, alignSelf: 'flex-start', marginTop: 24 }]}>
            <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>Rebajas de Steam y sus fechas</Text>
          </Pressable>
          <Text accessibilityRole="header" aria-level={2} style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '700', marginTop: 28 }}>Ofertas por tienda</Text>
          <View style={s.chips}>
            {STORE_PAGE_IDS.map((x) => (
              <Pressable key={x} onPress={() => router.push({ pathname: '/tienda/[store]', params: { store: x } })} accessibilityRole="link" accessibilityLabel={`Página de ${STORE_PAGES[x]?.name}`} style={[s.chip, { backgroundColor: colors.surface }]}>
                <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>{STORE_PAGES[x]?.name}</Text>
              </Pressable>
            ))}
          </View>
        </>
      }
    />
  );
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});

export default function Ofertas() {
  return WEB_APP ? <DealsPage /> : <AppOfertas />;
}
