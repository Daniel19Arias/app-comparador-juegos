import { DISMISS_ON_DRAG } from '../lib/keyboard';
import { pctText } from '../features/pct';
import { useDeferredValue, useMemo, useState, type ReactElement } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DEAL_SORTS, DEFAULT_DEAL_QUERY, dealStoresCount, listDeals, searchDeals, type DealSort } from '../features/dealList';
import { dealFichaKey } from '../features/dealVariants';
import { dealStores } from '../features/deals';
import { useAllDeals } from '../features/feeds';
import { formatMoney, spokenBestPrice } from '../features/money';
import { useCountry } from '../features/useStoredState';
import type { StoreId } from '../stores/types';
import { STORE_NAMES } from '../theme/stores';
import { fonts, fontSize, useTheme } from '../theme/tokens';
import { SearchIcon } from './Brand';
import { StateMessage } from './EmptyState';
import { TAB_BAR_SPACE } from './GlassTabBar';
import { StoreRow } from './StoreRow';
import { GRID_MAX_WIDTH, GRID_PADDING } from './useGrid';

/**
 * Pantalla de la app con TODAS las ofertas vigentes (no solo las de mayor porcentaje): buscador, orden y tiendas. Es una lista virtualizada:
 * solo se montan las filas que se ven. `store` / `minimum`: tienda y descuento mínimo fijos de la pantalla.
 */
export function DealList({ store: fixed, minimum = null, header, footer, empty }: {
  store?: StoreId; minimum?: number | null; header: ReactElement; footer?: ReactElement; empty: string;
}) {
  const { colors } = useTheme();
  const router = useRouter();
  const [country] = useCountry();
  const { data, failed, retry } = useAllDeals(country);
  const [picked, setPicked] = useState<StoreId | 'all'>('all');
  const [sort, setSort] = useState<DealSort>(DEFAULT_DEAL_QUERY.sort);
  const [text, setText] = useState('');
  const typed = useDeferredValue(text.trim()); // teclear no espera a que se filtre
  const store = fixed ?? picked;
  const list = useMemo(() => (data ? listDeals(data, { ...DEFAULT_DEAL_QUERY, store, sort, min: minimum }) : []), [data, store, sort, minimum]);
  const shown = useMemo(() => searchDeals(list, typed), [list, typed]);
  const stores = useMemo(() => (data && !fixed ? dealStoresCount(data).map((x) => x.store) : []), [data, fixed]);
  const ready = data !== null;
  const muted = { color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm } as const;

  const chip = (id: string, label: string, on: boolean, onPress: () => void, spoken: string) => (
    <Pressable key={id} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={spoken} style={[s.chip, { backgroundColor: on ? colors.accentFill : colors.surface }]}>
      <Text style={{ color: on ? '#FFFFFF' : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );

  const top = (
    <View style={s.top}>
      {header}
      {failed ? (
        <StateMessage text="No hemos podido cargar las ofertas" detail="Comprueba tu conexión e inténtalo de nuevo." onRetry={retry} icon={{ symbol: 'wifi.slash', glyph: '!' }} />
      ) : !ready ? (
        <Text style={[muted, s.note]}>Cargando ofertas…</Text>
      ) : list.length === 0 && picked === 'all' ? (
        <Text style={[muted, s.note]}>{empty}</Text>
      ) : (
        <>
          <View style={[s.search, { backgroundColor: colors.surface }]}>
            <SearchIcon color={colors.textMuted} />
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Buscar en las ofertas"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Buscar en las ofertas"
              returnKeyType="search"
              autoCorrect={false}
              style={[s.input, { color: colors.text, fontFamily: fonts.body, outlineStyle: 'none' } as object]}
            />
            {text !== '' && (
              <Pressable onPress={() => setText('')} accessibilityRole="button" accessibilityLabel="Borrar lo escrito" style={s.clear}>
                <Text style={[muted, { fontWeight: '700' }]}>Borrar</Text>
              </Pressable>
            )}
          </View>
          {stores.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.chips}>
              {chip('all', 'Todas', picked === 'all', () => setPicked('all'), 'Ofertas de Todas')}
              {stores.map((id) => chip(id, STORE_NAMES[id], picked === id, () => setPicked(id), `Ofertas de ${STORE_NAMES[id]}`))}
            </ScrollView>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.chips}>
            {DEAL_SORTS.map((x) => chip(x.id, x.label, sort === x.id, () => setSort(x.id), `Ordenar por ${x.label}`))}
          </ScrollView>
          <Text style={[muted, s.note]} accessibilityLiveRegion="polite">{shown.length} {shown.length === 1 ? 'juego' : 'juegos'} en oferta{typed ? ` para «${typed}»` : ''}</Text>
        </>
      )}
    </View>
  );

  const elsewhere = ready && !failed && typed.length >= 2 && (
    <Pressable
      onPress={() => router.push({ pathname: '/', params: { q: typed, fav: '0' } })}
      accessibilityRole="link"
      accessibilityLabel={`Buscar ${typed} en todas las tiendas`}
      style={[s.chip, s.elsewhere, { backgroundColor: colors.surface }]}
    >
      <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>Buscar «{typed}» en todas las tiendas</Text>
    </Pressable>
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={s.page}
      data={shown}
      keyExtractor={(d) => `${d.key}|${d.url}`}
      renderItem={({ item: d, index }) => (
        <StoreRow
          uri={d.imageUrl}
          title={d.title}
          subtitle={fixed ? (d.regularPrice != null ? `Antes ${formatMoney(d.regularPrice, d.currency)}` : STORE_NAMES[d.store]) : dealStores(d)}
          action={formatMoney(d.price, d.currency)}
          badge={pctText(d.discountPct)}
          onPress={() => router.push({ pathname: '/juego/[key]', params: { key: dealFichaKey(d.title) } })}
          label={`${d.title}. ${spokenBestPrice(d.price, d.currency, STORE_NAMES[d.store], d.discountPct)}. Abre la ficha`}
          last={index === shown.length - 1}
        />
      )}
      ListHeaderComponent={top}
      ListFooterComponent={<View style={s.bottom}>{elsewhere}{footer}</View>}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={DISMISS_ON_DRAG}
      initialNumToRender={10}
      maxToRenderPerBatch={8}
      windowSize={7}
    />
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING, paddingBottom: 48 + TAB_BAR_SPACE },
  top: { marginBottom: 4 },
  note: { marginTop: 14 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingHorizontal: 14, marginTop: 16 },
  input: { flex: 1, minWidth: 0, minHeight: 48, fontSize: fontSize.md },
  clear: { minHeight: 44, justifyContent: 'center', paddingLeft: 8 },
  chips: { flexDirection: 'row', gap: 8, paddingTop: 12 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  elsewhere: { alignSelf: 'flex-start', minHeight: 44, marginTop: 16 },
  bottom: { marginTop: 8 },
});
