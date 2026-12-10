import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StoreRow } from '../src/components/StoreRow';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { formatMoney, spokenBestPrice } from '../src/features/money';
import { useCountry, useFeaturedDeals } from '../src/features/useStoredState';
import { normalizeTitle } from '../src/services/grouping';
import { STORE_NAMES } from '../src/theme/stores';
import { fonts, fontSize, useTheme } from '../src/theme/tokens';
import { pageMetadata } from '../src/features/seo';

/** Metadatos del HTML prerenderizado (web estática). */
export const generateMetadata = () => pageMetadata({ title: 'Mejores ofertas | Comparador de Juegos', description: 'Las mejores ofertas del momento en Steam, Epic Games, GOG, Xbox y PlayStation, ordenadas por descuento.', path: '/ofertas' });

/** «Ver todo» de las mejores ofertas: lista completa con filtro por tienda (los chips solo salen aquí). */
export default function Ofertas() {
  const { colors } = useTheme();
  const router = useRouter();
  const [country] = useCountry();
  const deals = useFeaturedDeals(country);
  const [store, setStore] = useState<string>('all');
  const stores = useMemo(() => [...new Set((deals ?? []).map((d) => d.store))], [deals]);
  const shown = (deals ?? []).filter((d) => store === 'all' || d.store === store);
  const chip = (id: string, label: string) => {
    const on = store === id;
    return (
      <Pressable
        key={id}
        onPress={() => setStore(id)}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`Ofertas de ${label}`}
        style={[s.chip, { backgroundColor: on ? colors.focus : colors.surface }]}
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
      {deals === null ? (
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
              subtitle={STORE_NAMES[d.store]}
              action={formatMoney(d.price, d.currency)}
              badge={`-${d.discountPct}%`}
              onPress={() => router.push({ pathname: '/juego/[key]', params: { key: normalizeTitle(d.title) } })}
              label={`${d.title}. ${spokenBestPrice(d.price, d.currency, STORE_NAMES[d.store], d.discountPct)}. Abre la ficha`}
              last={i === shown.length - 1}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
