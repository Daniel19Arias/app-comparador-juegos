import { useEffect, useMemo, useRef, useState } from 'react';
import { View, TextInput, FlatList, ScrollView, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { compareGame, type CompareResult } from '../src/services/compare';
import { GameCard } from '../src/components/GameCard';
import { GameCardSkeleton } from '../src/components/GameCardSkeleton';
import { EmptyState, StateMessage } from '../src/components/EmptyState';
import { Brand, SearchIcon } from '../src/components/Brand';
import { CountrySelect } from '../src/components/CountrySelect';
import { FilterBar } from '../src/components/FilterBar';
import { FavoritesGrid } from '../src/components/FavoriteCard';
import { useGrid, GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { useTheme, fonts, fontSize } from '../src/theme/tokens';
import { applyFilters, availableStores, DEFAULT_FILTERS, hasActiveFilters, type FilterState } from '../src/features/filters';
import { useCountry, useFavorites } from '../src/features/useStoredState';

const isAbort = (e: unknown) => !!e && typeof e === 'object' && (e as { name?: string }).name === 'AbortError';

export default function Search() {
  const { colors, radius } = useTheme();
  const { width } = useWindowDimensions();
  const { numColumns, cellWidth, gap } = useGrid();
  const wide = width >= 640;
  const [inputFocused, setInputFocused] = useState(false);
  const [q, setQ] = useState('');
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [favView, setFavView] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [country, setCountry] = useCountry();
  const { favorites, toggleGame, remove, has } = useFavorites();

  // Búsqueda mientras se escribe: espera a que el usuario deje de teclear (debounce) y cancela con
  // un AbortController la búsqueda anterior para que un resultado lento no pise a uno más reciente.
  const DEBOUNCE_MS = 400;
  const MIN_CHARS = 2;
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipDebounceFor = useRef<string | null>(null);
  const countryRef = useRef(country);
  countryRef.current = country;

  async function run(query: string, cc: string = countryRef.current) {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    try {
      const res = await compareGame(query, cc, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setResult(res);
      // Las tiendas elegidas pertenecían a la búsqueda anterior.
      setFilters((f) => (f.stores.length ? { ...f, stores: [] } : f));
    } catch (e) {
      if (ctrl.signal.aborted || isAbort(e)) return; // cancelada a propósito: no es un error
      setResult(null);
      setError('No se pudo completar la búsqueda. Inténtalo de nuevo.');
    } finally {
      // Si fue cancelada, quien la cancela decide el estado de carga.
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const query = q.trim();
    abortRef.current?.abort();
    if (query.length < MIN_CHARS) {
      setResult(null);
      setError(null);
      setLoading(false);
      return;
    }
    const delay = skipDebounceFor.current === query ? 0 : DEBOUNCE_MS;
    skipDebounceFor.current = null;
    timerRef.current = setTimeout(() => run(query), delay);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [q]);

  // Cambiar de país relanza la búsqueda actual sin esperar al debounce.
  const firstCountry = useRef(true);
  useEffect(() => {
    if (firstCountry.current) {
      firstCountry.current = false;
      return;
    }
    const query = q.trim();
    if (query.length >= MIN_CHARS) {
      if (timerRef.current) clearTimeout(timerRef.current);
      run(query, country);
    }
  }, [country]);

  useEffect(() => () => abortRef.current?.abort(), []);

  /** Lanza la búsqueda de un título ya (sugerencias y favoritos), sin esperar al debounce. */
  function pick(title: string) {
    skipDebounceFor.current = title.trim();
    setFavView(false);
    setQ(title);
  }

  function submit() {
    if (trimmed.length < MIN_CHARS) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    run(trimmed);
  }

  const games = result?.games ?? [];
  const visible = useMemo(() => applyFilters(games, filters), [result, filters]);
  const storesPresent = useMemo(() => availableStores(games), [result]);
  const hasResults = !!result && games.length > 0;
  const showBar = hasResults || favorites.length > 0 || favView;

  const allFailed = result && result.games.length === 0 && result.failed.length > 0;
  const trimmed = q.trim();
  const retry = () => run(trimmed);

  const filtered = hasResults && visible.length === 0;

  return (
    <View style={[s.c, { backgroundColor: colors.bg }]}>
      <View style={[s.header, { borderBottomColor: colors.border, backgroundColor: colors.bg }]}>
        <View style={[s.headerInner, wide && s.headerWide]}>
          <Brand />
          <View style={[s.searchRow, wide && s.searchRowWide]}>
            <View
              style={[
                s.inputWrap,
                { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.plate },
                wide && s.inputWide,
              ]}
            >
              <SearchIcon color={colors.textMuted} />
              <TextInput
                style={[s.input, { color: colors.text, fontFamily: fonts.body, outlineStyle: 'none' } as object]}
                placeholder="Buscar un juego"
                placeholderTextColor={colors.textMuted}
                value={q}
                onChangeText={(text) => {
                  setQ(text);
                  setFavView(false);
                }}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                onSubmitEditing={submit}
                returnKeyType="search"
                accessibilityLabel="Buscar juego"
                autoCorrect={false}
              />
              {q.length > 0 && (
                <Pressable
                  onPress={() => setQ('')}
                  accessibilityRole="button"
                  accessibilityLabel="Borrar búsqueda"
                  style={s.clear}
                >
                  <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm }}>Borrar</Text>
                </Pressable>
              )}
              <View pointerEvents="none" style={[s.line, { backgroundColor: inputFocused ? colors.focus : 'transparent' }]} />
            </View>
            <View style={wide && s.countryWide}>
              <CountrySelect value={country} onChange={setCountry} open={countryOpen} onOpenChange={setCountryOpen} />
            </View>
          </View>
        </View>
      </View>

      {countryOpen && (
        <Pressable
          onPress={() => setCountryOpen(false)}
          accessibilityElementsHidden
          importantForAccessibility="no"
          tabIndex={-1}
          style={s.backdrop}
        />
      )}

      {showBar && (
        <FilterBar
          filters={filters}
          onChange={setFilters}
          stores={storesPresent}
          showResultFilters={hasResults && !favView}
          favoritesView={favView}
          favoritesCount={favorites.length}
          onToggleFavorites={() => setFavView((v) => !v)}
        />
      )}

      <View style={s.body}>
        {favView ? (
          <ScrollView contentContainerStyle={s.inner} keyboardShouldPersistTaps="handled">
            {favorites.length === 0 ? (
              <StateMessage text="Aún no tienes favoritos" detail="Toca el marcador junto al título de un juego para guardarlo aquí." />
            ) : (
              <>
                <Text style={[s.favNote, { color: colors.textMuted, fontFamily: fonts.body }]}>
                  Pulsa Buscar precios para ver dónde sale más barato cada juego.
                </Text>
                <FavoritesGrid items={favorites} onSearch={pick} onRemove={remove} />
              </>
            )}
          </ScrollView>
        ) : loading ? (
          <View style={s.inner}>
            <GameCardSkeleton count={numColumns * 2} />
          </View>
        ) : (
          <FlatList
            key={numColumns}
            numColumns={numColumns}
            columnWrapperStyle={numColumns > 1 ? { gap } : undefined}
            data={visible}
            keyExtractor={(g) => g.key}
            renderItem={({ item }) => (
              <View style={{ width: cellWidth, marginBottom: 32 }}>
                <GameCard game={item} favorite={has(item.key)} onToggleFavorite={toggleGame} />
              </View>
            )}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.inner}
            ListHeaderComponent={
              <View accessibilityLiveRegion="polite">
                {allFailed ? (
                  <StateMessage tone="danger" text="Ninguna tienda respondió" detail="Revisa tu conexión." onRetry={retry} />
                ) : error ? (
                  <StateMessage tone="danger" text={error} onRetry={retry} />
                ) : null}
                {result && result.failed.length > 0 && !allFailed && (
                  <Text style={[s.warn, { color: colors.textMuted, fontFamily: fonts.body }]}>
                    Sin respuesta de {result.failed.map((f) => f.name).join(', ')}
                  </Text>
                )}
              </View>
            }
            ListEmptyComponent={
              error || allFailed ? null : filtered ? (
                <StateMessage
                  text="Ningún juego coincide con los filtros"
                  detail="Prueba a quitar alguno para ver más resultados."
                  actionLabel="Quitar filtros"
                  onRetry={hasActiveFilters(filters) ? () => setFilters({ ...DEFAULT_FILTERS, sort: filters.sort }) : undefined}
                />
              ) : result ? (
                <StateMessage text="No se encontraron juegos" detail="Prueba con otro título o revisa la ortografía." />
              ) : (
                <EmptyState
                  onPick={pick}
                  favorites={favorites}
                  onRemoveFavorite={remove}
                  onShowFavorites={() => setFavView(true)}
                />
              )
            }
            style={s.list}
          />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1 },
  header: { borderBottomWidth: 1, paddingVertical: 16, zIndex: 10 },
  headerInner: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', gap: 12, paddingHorizontal: GRID_PADDING },
  headerWide: { flexDirection: 'row', alignItems: 'center', gap: 32 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchRowWide: { flex: 1 },
  countryWide: { marginLeft: 'auto' },
  inputWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, paddingHorizontal: 16, overflow: 'hidden' },
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2 },
  inputWide: { maxWidth: 560 },
  input: { flex: 1, minWidth: 0, minHeight: 50, fontSize: fontSize.md },
  clear: { minHeight: 44, paddingLeft: 8, justifyContent: 'center' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 5 },
  body: { flex: 1 },
  inner: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING, paddingTop: 20 },
  list: { flex: 1 },
  warn: { fontSize: fontSize.sm, marginBottom: 16 },
  favNote: { fontSize: fontSize.sm, marginBottom: 20 },
});
