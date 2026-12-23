import { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View, TextInput, FlatList, ScrollView, Text, Pressable, StyleSheet, useWindowDimensions, Platform, RefreshControl, BackHandler, Keyboard, LayoutAnimation, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { DISMISS_ON_DRAG } from '../src/lib/keyboard';
import { GameCard } from '../src/components/GameCard';
import { Reveal } from '../src/components/Reveal';
import { GameRow } from '../src/components/GameRow';
import { GameCardSkeleton } from '../src/components/GameCardSkeleton';
import { LibraryImport } from '../src/components/LibraryImport';
import { ImportCenter } from '../src/components/ImportCenter';
import { SteamImport } from '../src/components/SteamImport';
import { EmptyState, StateMessage } from '../src/components/EmptyState';
import { Suggestions } from '../src/components/Suggestions';
import { suggest } from '../src/features/suggest';
import trackedJson from '../data/tracked-games.json';
import { Brand, SearchIcon } from '../src/components/Brand';
import { CountrySelect } from '../src/components/CountrySelect';
import { FilterBar } from '../src/components/FilterBar';
import { AlertsBanner } from '../src/components/AlertsBanner';
import { AndroidHome } from '../src/components/AndroidHome';
import { FavoritesGrid } from '../src/components/FavoriteCard';
import { FavoritesList } from '../src/components/FavoritesList';
import { useGrid, GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE, ANDROID, APPLE, IOS, useDepth, useReducedMotion, WEB_APP } from '../src/theme/tokens';
import { FavoritesPage, Home, Results } from '../src/web';
import { DEFAULT_FILTERS, hasActiveFilters } from '../src/features/filters';
import { useAllDeals } from '../src/features/feeds';
import { POPULAR } from '../src/features/suggest';
import { Icon } from '../src/components/Icon';
import { useCountry, useFavorites, useAlerts, useFreeGamesState, useViewMode, useRecentSearches, useOnline, useOwned } from '../src/features/useStoredState';
import { MIN_QUERY, useGameSearch } from '../src/features/useGameSearch';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { tapLight } from '../src/lib/haptics';
import { useAndroidBack } from '../src/lib/useAndroidBack';
import { homeBackAction } from '../src/features/backAction';
import { onTabHome } from '../src/features/tabHome';

/** Aviso discreto de tiendas caídas: qué falló y reintento de la búsqueda actual (los fallos no se cachean). */
function FailedStores({ summary, detail, onRetry }: { summary: string; detail: string; onRetry: () => void }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  if (APPLE) {
    // iOS: una sola línea discreta con el reintento al final, no una caja.
    return (
      <Pressable onPress={onRetry} accessibilityRole="button" accessibilityLabel={`${summary}. Reintentar la búsqueda`} style={s.failedCompact}>
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs }}>
          {summary}. <Text style={{ color: colors.focus, fontWeight: '600' }}>Reintentar</Text>
        </Text>
      </Pressable>
    );
  }
  return (
    <View style={[s.failed, { borderColor: colors.border, borderRadius: radius.plate }]}>
      <View style={s.failedText}>
        <Text style={[s.failedTitle, { color: colors.text, fontFamily: fonts.body }]}>{summary}</Text>
        <Text style={[s.failedDetail, { color: colors.textMuted, fontFamily: fonts.body }]}>{detail}</Text>
      </View>
      <Pressable
        onPress={onRetry}
        onFocus={(e) => setFocused(focusVisible(e))}
        onBlur={() => setFocused(false)}
        accessibilityRole="button"
        accessibilityLabel="Reintentar la búsqueda"
        style={[s.failedBtn, { borderColor: colors.border, borderRadius: radius.row }, focusRing(colors.focus, focused)]}
      >
        <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Reintentar</Text>
      </Pressable>
    </View>
  );
}

const CATALOG: string[] = (trackedJson as { games: string[] }).games;

function AppSearch() {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  const { width } = useWindowDimensions();
  const { numColumns, cellWidth, gap } = useGrid();
  // La cabecera pasa a una sola fila (marca | buscador | país) desde 800 px; antes, a 640 px, el buscador se quedaba en ~50-90 px.
  const wide = width >= 800;
  const [inputFocused, setInputFocused] = useState(false);
  const online = useOnline();
  const { fav: favParam, q: qParam } = useLocalSearchParams<{ fav?: string; q?: string }>();
  const [favView, setFavView] = useState(false);
  // La pestaña «Favoritos» de la barra inferior navega con ?fav=1 (y «Buscar» con ?fav=0).
  useEffect(() => {
    if (favParam === '1') setFavView(true);
    else if (favParam === '0') setFavView(false);
  }, [favParam]);
  // La barra inferior marca la pestaña según la dirección: al pasar de Favoritos a una búsqueda (o al revés) se cambian las dos.
  const router = useRouter();
  const showFavorites = (on: boolean) => {
    setFavView(on);
    if (APPLE && (favParam === '1') !== on) router.setParams({ fav: on ? '1' : '0' });
  };
  const [favSeen, setFavSeen] = useState(false);
  useEffect(() => { if (favView) setFavSeen(true); }, [favView]);
  const [countryOpen, setCountryOpen] = useState(false);
  const [country, setCountry] = useCountry();
  const [viewMode, setViewMode] = useViewMode();
  const ownedList = useOwned();
  const { favorites, toggleGame, remove, has, addMany } = useFavorites();
  const [reloadKey, setReloadKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  // Todas las ofertas: de ahí salen el escaparate, las de tus favoritos y las cifras del inicio (y la pantalla «Ofertas» ya las tiene).
  const { data: deals, failed: dealsFailed, retry: retryDeals } = useAllDeals(country);
  const { games: freeGames, status: freeStatus } = useFreeGamesState(reloadKey);
  const { hits: alertHits, clear: clearAlert, get: getAlert } = useAlerts(country);
  const { recent: recentSearches, record: recordSearch, clear: clearSearches } = useRecentSearches();
  const { q, setQ, searchNow, rerun, result, loading, gotPartial, error, games, visible, stores: storesPresent, lows, filters, setFilters, failure, allFailed } = useGameSearch(country, recordSearch);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const inputRef = useRef<TextInput>(null);
  // Atajo de teclado (web): «/» enfoca el buscador, como en las webs de tiendas.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || t?.tagName === 'INPUT' || t?.tagName === 'TEXTAREA' || t?.isContentEditable) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  // Enlace compartible (web): la búsqueda vive en la URL (`/?q=hades`). Al abrir con `q` se lanza sola; al buscar se
  // actualiza la dirección sin añadir entradas al historial del navegador.
  const urlQueryRead = useRef<string | null>(null);
  useEffect(() => {
    if (typeof qParam !== 'string' || urlQueryRead.current === qParam) return;
    urlQueryRead.current = qParam;
    const wanted = qParam.trim().slice(0, 80);
    if (wanted.length >= MIN_QUERY) {
      setFavView(false);
      searchNow(wanted);
    }
  }, [qParam]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (urlQueryRead.current === null && typeof qParam === 'string' && q === '') return; // aún no se ha aplicado el `q` de la dirección
    const t = q.trim();
    const url = new URL(window.location.href);
    if (t.length >= MIN_QUERY) url.searchParams.set('q', t);
    else url.searchParams.delete('q');
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url.toString());
  }, [q, qParam]);

  const backToHome = () => { setQ(''); inputRef.current?.blur(); setSuggestOpen(false); };
  useEffect(() => onTabHome(backToHome));
  useAndroidBack(() => {
    const action = homeBackAction({ query: q, favorites: favView });
    if (action === 'go-home') showFavorites(false);
    else if (action === 'clear-search') backToHome();
    else BackHandler.exitApp();
    return true;
  });

  /** Lanza la búsqueda de un título ya (sugerencias y favoritos), sin esperar al debounce. */
  function pick(title: string) {
    showFavorites(false);
    searchNow(title);
  }

  function submit() {
    if (trimmed.length < MIN_QUERY) return;
    if (Platform.OS !== 'web') Keyboard.dismiss(); // se ven los resultados sin el teclado encima
    tapLight();
    rerun();
  }

  // Deslizar hacia abajo: con resultados repite la búsqueda; en el inicio recarga ofertas y juegos gratis.
  function onRefresh() {
    setRefreshing(true);
    tapLight();
    if (result && trimmed) rerun();
    else { setReloadKey((k) => k + 1); retryDeals(); }
    setTimeout(() => setRefreshing(false), 900);
  }

  // Título grande que se contrae (solo iPhone): al bajar en la lista se oculta el logotipo y queda el buscador; histéresis para no parpadear.
  const reducedMotion = useReducedMotion();
  const [collapsed, setCollapsed] = useState(false);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    // Solo iPhone: en Android, cambiar la altura de la cabecera mientras se desliza hace que el scroll se trabe.
    if (!IOS) return;
    const y = e.nativeEvent.contentOffset.y;
    const next = collapsed ? y > 8 : y > 72;
    if (next !== collapsed) {
      if (!reducedMotion) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setCollapsed(next);
    }
  };
  const hasResults = !!result && games.length > 0;
  // En iOS los favoritos se abren desde la barra inferior: la barra de filtros solo sale con resultados.
  const showBar = APPLE ? hasResults && !favView : hasResults || favorites.length > 0 || favView;

  const trimmed = q.trim();
  const listMode = APPLE || viewMode === 'list';
  const filtered = hasResults && visible.length === 0;

  const favPane = (
          <ScrollView key="favs" contentContainerStyle={[s.inner, { paddingBottom: GRID_PADDING + TAB_BAR_SPACE }]} keyboardShouldPersistTaps="handled" keyboardDismissMode={DISMISS_ON_DRAG} onScroll={IOS ? onScroll : undefined} scrollEventThrottle={16}>
            {favorites.length === 0 ? (
              <StateMessage icon={{ symbol: 'bookmark', glyph: '★' }} text="Aún no tienes favoritos" detail="Toca el marcador junto al título de un juego para guardarlo aquí y ver su mejor precio cada día." actionLabel={APPLE ? 'Ver ofertas' : undefined} onRetry={APPLE ? () => router.push('/ofertas') : undefined} />
            ) : (
              <>
                {APPLE ? (
                  <FavoritesList items={favorites} country={country} getAlert={getAlert} isOwned={ownedList.isOwned} onRemove={remove} />
                ) : (
                  <>
                    <Text style={[s.favNote, { color: colors.textMuted, fontFamily: fonts.body }]}>
                      Pulsa Buscar precios para ver dónde sale más barato cada juego.
                    </Text>
                    <FavoritesGrid items={favorites} onSearch={pick} onRemove={remove} />
                  </>
                )}
              </>
            )}
            {/* Fuera del condicional: al importar, la lista pasa de vacía a llena y el mensaje no debe perderse. */}
            {APPLE ? (
              <ImportCenter onImportFavorites={addMany} onAddOwned={ownedList.addMany} ownedCount={ownedList.owned.length} />
            ) : (
              <>
                <SteamImport onImport={addMany} />
                <LibraryImport onAdd={ownedList.addMany} count={ownedList.owned.length} />
              </>
            )}
          </ScrollView>
  );
  const mainPane = loading && !gotPartial ? (
          <View style={s.inner}>
            <GameCardSkeleton count={numColumns * 2} />
          </View>
        ) : ANDROID && !result && !error && !allFailed ? (
          <AndroidHome
            banner={alertHits.length > 0 ? <AlertsBanner hits={alertHits} onDismiss={clearAlert} /> : null}
            onShowFavorites={() => showFavorites(true)}
            deals={deals}
            dealsFailed={dealsFailed}
            onRetryDeals={retryDeals}
            freeGames={freeGames}
            freeStatus={freeStatus}
            onRetryFree={() => setReloadKey((k) => k + 1)}
            favorites={favorites}
            onFocusSearch={() => inputRef.current?.focus()}
            country={country}
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        ) : (
          <FlatList
            key={listMode ? 'list' : numColumns}
            numColumns={listMode ? 1 : numColumns}
            columnWrapperStyle={!listMode && numColumns > 1 ? { gap } : undefined}
            data={visible}
            extraData={[lows, ownedList.owned]}
            keyExtractor={(g) => g.key}
            renderItem={({ item, index }) =>
              listMode ? (
                <GameRow game={item} favorite={has(item.key)} onToggleFavorite={toggleGame} historicLow={lows.has(item.key)} owned={ownedList.isOwned(item.key)} />
              ) : (
                <View style={{ width: cellWidth, marginBottom: 32 }}>
                  <Reveal index={index}>
                    <GameCard game={item} favorite={has(item.key)} onToggleFavorite={toggleGame} historicLow={lows.has(item.key)} owned={ownedList.isOwned(item.key)} />
                  </Reveal>
                </View>
              )
            }
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={DISMISS_ON_DRAG}
            onScroll={IOS ? onScroll : undefined}
            scrollEventThrottle={16}
            initialNumToRender={8}
            windowSize={7}
            {...(Platform.OS !== 'web' ? { refreshControl: <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} /> } : {})}
            contentContainerStyle={[s.inner, { paddingBottom: GRID_PADDING + TAB_BAR_SPACE }]}
            ListHeaderComponent={
              <View accessibilityLiveRegion="polite">
                {result?.searched && games.length > 0 && (
                  <Text style={[s.favNote, { color: colors.textMuted, fontFamily: fonts.body }]}>Resultados de «{result.searched}»</Text>
                )}
                {loading && (
                  <Text style={[s.favNote, { color: colors.textMuted, fontFamily: fonts.body }]}>Buscando en más tiendas…</Text>
                )}
                {allFailed ? (
                  <StateMessage icon={{ symbol: 'wifi.exclamationmark', glyph: '!' }} tone="danger" text="Ninguna tienda respondió" detail={failure?.detail ?? 'Revisa tu conexión.'} onRetry={rerun} />
                ) : error ? (
                  <StateMessage icon={{ symbol: 'exclamationmark.triangle.fill', glyph: '!' }} tone="danger" text={error} onRetry={rerun} />
                ) : null}
                {failure && !allFailed && <FailedStores summary={failure.summary} detail={failure.detail} onRetry={rerun} />}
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
                <StateMessage icon={{ symbol: 'magnifyingglass', glyph: '⌕' }} text="No se encontraron juegos" detail="Prueba con otro título o revisa la ortografía." />
              ) : (
                <>
                  <AlertsBanner hits={alertHits} onDismiss={clearAlert} />
                  <EmptyState
                    onPick={pick}
                    country={country}
                    deals={deals}
                    dealsFailed={dealsFailed}
                    onRetryDeals={retryDeals}
                    freeGames={freeGames}
                    freeStatus={freeStatus}
                    onRetryFree={() => setReloadKey((k) => k + 1)}
                    favorites={favorites}
                    onRemoveFavorite={remove}
                    onShowFavorites={() => showFavorites(true)}
                    onFocusSearch={() => inputRef.current?.focus()}
                  />
                </>
              )
            }
            style={s.list}
          />
        );

  return (
    <View style={[s.c, { backgroundColor: colors.bg }]}>
      <View style={[s.header, { borderBottomColor: colors.border, backgroundColor: colors.bg }, APPLE && { backgroundColor: 'transparent', borderBottomWidth: 0 }]}>
        <View style={[s.headerInner, wide && s.headerWide]}>
          {APPLE && collapsed ? null : <Brand />}
          <View style={[s.searchRow, wide && s.searchRowWide]}>
            <View
              style={[
                s.inputWrap,
                { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.plate },
                APPLE && s.inputApple,
                APPLE && depth.soft,
                wide && s.inputWide,
              ]}
            >
              <SearchIcon color={colors.textMuted} />
              <TextInput
                ref={inputRef}
                style={[s.input, { color: colors.text, fontFamily: fonts.body, outlineStyle: 'none' } as object]}
                placeholder={APPLE ? 'Buscar juegos y ofertas' : 'Buscar un juego'}
                placeholderTextColor={colors.textMuted}
                value={q}
                onChangeText={(text) => {
                  setQ(text);
                  if (favView) showFavorites(false);
                }}
                onFocus={() => { setInputFocused(true); setSuggestOpen(true); }}
                onBlur={() => { setInputFocused(false); setTimeout(() => setSuggestOpen(false), 150); }}
                onSubmitEditing={submit}
                returnKeyType="search"
                accessibilityLabel="Buscar juego"
                autoCorrect={false}
              />
              {APPLE && q.length > 0 && !loading && (
                <Pressable onPress={submit} accessibilityRole="button" accessibilityLabel="Buscar" style={[s.goBtn, { backgroundColor: colors.accentFill }]}>
                  <Text style={{ color: '#FFFFFF', fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>Buscar</Text>
                </Pressable>
              )}
              {q.length > 0 && (
                <Pressable
                  onPress={() => setQ('')}
                  accessibilityRole="button"
                  accessibilityLabel="Borrar búsqueda"
                  style={s.clear}
                >
                  {APPLE ? <Icon symbol="xmark.circle.fill" glyph="✕" size={18} color={colors.textMuted} /> : <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm }}>Borrar</Text>}
                </Pressable>
              )}
              {!APPLE && <View pointerEvents="none" style={[s.line, { backgroundColor: inputFocused ? colors.accentFill : 'transparent' }]} />}
            </View>
            {APPLE && inputFocused ? (
              <Pressable
                onPress={() => { inputRef.current?.blur(); setSuggestOpen(false); }}
                accessibilityRole="button"
                accessibilityLabel="Cancelar la búsqueda"
                style={s.cancel}
              >
                <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.md }}>Cancelar</Text>
              </Pressable>
            ) : (
              <View style={wide && s.countryWide}>
                <CountrySelect value={country} onChange={setCountry} open={countryOpen} onOpenChange={setCountryOpen} />
              </View>
            )}
          </View>
        </View>
      </View>

      {suggestOpen && !loading && (
        <Suggestions
          heading={APPLE && !q ? (recentSearches.length ? 'Recientes' : 'Populares') : undefined}
          items={suggest(q, recentSearches, CATALOG, undefined, POPULAR)}
          onClear={APPLE && !q && recentSearches.length ? clearSearches : undefined}
          onPick={(t) => { setSuggestOpen(false); pick(t); }}
        />
      )}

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
          onToggleFavorites={() => showFavorites(!favView)}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />
      )}

      {!online && (
        <Text accessibilityRole="alert" style={[s.offline, { color: colors.onSignal, backgroundColor: colors.signal, fontFamily: fonts.body }]}>
          Sin conexión. Los precios no se actualizan hasta que vuelvas a tener red.
        </Text>
      )}

      <View style={s.body}>
        {/* Android: Inicio y Favoritos se quedan montados y solo se oculta el que no toca; volver a montarlos en cada cambio de
            pestaña dejaba el móvil trabado (visto en un Galaxy S8). */}
        {(favView || (ANDROID && favSeen)) && <View style={favView ? s.pane : s.hidden}>{favPane}</View>}
        {(!favView || ANDROID) && <View style={favView ? s.hidden : s.pane}>{mainPane}</View>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1 },
  header: { borderBottomWidth: 1, paddingVertical: 16, zIndex: 10 },
  headerInner: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', gap: 12, paddingHorizontal: GRID_PADDING },
  headerWide: { flexDirection: 'row', alignItems: 'center', gap: 32 },
  goBtn: { minHeight: 32, borderRadius: 16, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', marginRight: 4 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchRowWide: { flex: 1 },
  countryWide: { marginLeft: 'auto' },
  cancel: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  inputWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, paddingHorizontal: 16, overflow: 'hidden' },
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2 },
  inputApple: { borderWidth: 0 },
  inputWide: { maxWidth: 560 },
  input: { flex: 1, minWidth: 0, minHeight: 50, fontSize: fontSize.md },
  clear: { minHeight: 44, paddingLeft: 8, justifyContent: 'center' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 5 },
  body: { flex: 1 },
  inner: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING, paddingTop: 20 },
  list: { flex: 1 },
  pane: { flex: 1 },
  hidden: { display: 'none' },
  failedCompact: { minHeight: 36, justifyContent: 'center', marginBottom: 12 },
  failed: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, borderWidth: 1, paddingLeft: 12, paddingVertical: 4, paddingRight: 4, marginBottom: 20, maxWidth: 640 },
  failedText: { flex: 1, minWidth: 200, paddingVertical: 4 },
  failedTitle: { fontSize: fontSize.sm, fontWeight: '600' },
  failedDetail: { fontSize: fontSize.xs, marginTop: 2 },
  failedBtn: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderWidth: 1 },
  offline: { fontSize: fontSize.sm, fontWeight: '600', paddingHorizontal: 16, paddingVertical: 8 },
  favNote: { fontSize: fontSize.sm, marginBottom: 20 },
});

/** `/` es la portada; con `?q=`, los resultados de esa búsqueda, y con `?fav=1`, los favoritos. En las apps, todo vive en una pantalla. */
export default function Search() {
  const { fav, q } = useLocalSearchParams<{ fav?: string; q?: string }>();
  if (!WEB_APP) return <AppSearch />;
  return fav === '1' ? <FavoritesPage /> : q ? <Results query={q} /> : <Home />;
}
