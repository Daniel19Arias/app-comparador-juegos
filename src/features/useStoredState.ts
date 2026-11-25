import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_COUNTRY, loadCountry, saveCountry } from './country';
import { addFavorite, isFavorite, loadFavorites, removeFavorite, saveFavorites, snapshotOf, type Favorite } from './favorites';
import type { GameResult } from '../services/grouping';
import { getAppStorage } from './storage';
import { DEFAULT_VIEW_MODE, loadViewMode, saveViewMode, type ViewMode } from './viewMode';
import { fetchFeaturedDeals } from '../services/deals';
import type { Deal } from './deals';
import { fetchFreeGames } from '../services/freeGames';
import type { FreeGame } from './freeGames';

/** Favoritos locales: carga al montar y guarda en cada cambio (si falla, sigue en memoria). */
export function useFavorites() {
  const [list, setList] = useState<Favorite[]>([]);
  const listRef = useRef<Favorite[]>([]);
  const touched = useRef(false);

  useEffect(() => {
    let alive = true;
    loadFavorites(getAppStorage()).then((saved) => {
      // Si el usuario ya tocó algo antes de que termine la carga, no se pisa su cambio.
      if (alive && !touched.current) {
        listRef.current = saved;
        setList(saved);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const commit = useCallback((next: Favorite[]) => {
    touched.current = true;
    listRef.current = next;
    setList(next);
    void saveFavorites(getAppStorage(), next);
  }, []);

  const toggle = useCallback(
    (fav: Favorite) => {
      const cur = listRef.current;
      commit(isFavorite(cur, fav.key) ? removeFavorite(cur, fav.key) : addFavorite(cur, fav));
    },
    [commit],
  );
  const toggleGame = useCallback((g: GameResult) => toggle(snapshotOf(g)), [toggle]);
  const remove = useCallback((key: string) => commit(removeFavorite(listRef.current, key)), [commit]);

  return { favorites: list, toggle, toggleGame, remove, has: (key: string) => isFavorite(list, key) };
}

/** País elegido, persistido. */
export function useCountry() {
  const [country, setCountryState] = useState(DEFAULT_COUNTRY);
  const touched = useRef(false);
  useEffect(() => {
    let alive = true;
    loadCountry(getAppStorage()).then((c) => {
      if (alive && !touched.current) setCountryState(c);
    });
    return () => {
      alive = false;
    };
  }, []);
  const setCountry = useCallback((code: string) => {
    touched.current = true;
    setCountryState(code);
    void saveCountry(getAppStorage(), code);
  }, []);
  return [country, setCountry] as const;
}

/** Modo de vista de resultados (rejilla / lista), persistido igual que el país. */
export function useViewMode() {
  const [mode, setModeState] = useState<ViewMode>(DEFAULT_VIEW_MODE);
  const touched = useRef(false);
  useEffect(() => {
    let alive = true;
    loadViewMode(getAppStorage()).then((m) => {
      if (alive && !touched.current) setModeState(m);
    });
    return () => {
      alive = false;
    };
  }, []);
  const setMode = useCallback((m: ViewMode) => {
    touched.current = true;
    setModeState(m);
    void saveViewMode(getAppStorage(), m);
  }, []);
  return [mode, setMode] as const;
}

/** Ofertas destacadas: una carga al abrir y otra al cambiar de país; [] si no hay datos (la sección no se muestra). */
export function useFeaturedDeals(country: string): Deal[] {
  const [deals, setDeals] = useState<Deal[]>([]);
  useEffect(() => {
    const ctrl = new AbortController();
    setDeals([]);
    fetchFeaturedDeals(country, ctrl.signal).then((d) => {
      if (!ctrl.signal.aborted) setDeals(d);
    });
    return () => ctrl.abort();
  }, [country]);
  return deals;
}

/** Juegos gratis vigentes: una sola carga al abrir (no dependen del país); [] si no hay datos (la sección no se muestra). */
export function useFreeGames(): FreeGame[] {
  const [games, setGames] = useState<FreeGame[]>([]);
  useEffect(() => {
    const ctrl = new AbortController();
    fetchFreeGames(ctrl.signal).then((g) => {
      if (!ctrl.signal.aborted) setGames(g);
    });
    return () => ctrl.abort();
  }, []);
  return games;
}
