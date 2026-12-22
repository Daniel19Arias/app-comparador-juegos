import { dealFichaKey } from '../src/features/dealVariants';
import { dealStores, groupDeals } from '../src/features/deals';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StoreRow } from '../src/components/StoreRow';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { formatMoney, spokenBestPrice } from '../src/features/money';
import { StateMessage } from '../src/components/EmptyState';
import { STORE_PAGES, STORE_PAGE_IDS } from '../src/features/storePages';
import { useCountry, useFeaturedDeals } from '../src/features/useStoredState';
import { STORE_NAMES } from '../src/theme/stores';
import { fonts, fontSize, useTheme, WEB_APP } from '../src/theme/tokens';
import { DealsPage } from '../src/web';

/** «Ver todo» de las mejores ofertas: lista completa con filtro por tienda (los chips solo salen aquí). */
function AppOfertas() {
  const { colors } = useTheme();
  const router = useRouter();
  const [country] = useCountry();
  const [reload, setReload] = useState(0);
  const { deals, failed } = useFeaturedDeals(country, reload);
  const [store, setStore] = useState<string>('all');
  const stores = useMemo(() => [...new Set((deals ?? []).map((d) => d.store))], [deals]);
  const shown = groupDeals((deals ?? []).filter((d) => store === 'all' || d.store === store));
  const chip = (id: string, label: string) => {
    const on = store === id;
    return (
      <Pressable
        key={id}
        onPress={() => setStore(id)}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`Ofertas de ${label}`}
        style={[s.chip, { backgroundColor: on ? colors.accentFill : colors.surface }]}
      >
        <Text style={{ color: on ? '#FFFFFF' : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 48 + TAB_BAR_SPACE }]}>
      <ScreenHeader title="Mejores ofertas" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel="Volver" />
      {stores.length > 1 && (
        <View style={s.chips}>
          {chip('all', 'Todas')}
          {stores.map((id) => chip(id, STORE_NAMES[id]))}
        </View>
      )}
      {failed ? (
        <StateMessage text="No hemos podido cargar las ofertas" detail="Comprueba tu conexión e inténtalo de nuevo." onRetry={() => setReload((k) => k + 1)} icon={{ symbol: 'wifi.slash', glyph: '!' }} />
      ) : deals === null ? (
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, marginTop: 16 }}>Cargando…</Text>
      ) : shown.length === 0 ? (
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, marginTop: 16 }}>Ahora mismo no hay ofertas.</Text>
      ) : (
        <View style={{ marginTop: 8 }}>
          {shown.map((d, i) => (
            <StoreRow
              key={d.key}
              uri={d.imageUrl}
              title={d.title}
              subtitle={dealStores(d)}
              action={formatMoney(d.price, d.currency)}
              badge={`-${d.discountPct}%`}
              onPress={() => router.push({ pathname: '/juego/[key]', params: { key: dealFichaKey(d.title) } })}
              label={`${d.title}. ${spokenBestPrice(d.price, d.currency, STORE_NAMES[d.store], d.discountPct)}. Abre la ficha`}
              last={i === shown.length - 1}
            />
          ))}
        </View>
      )}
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
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});

export default function Ofertas() {
  return WEB_APP ? <DealsPage /> : <AppOfertas />;
}
