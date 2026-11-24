import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_COUNTRY, loadCountry, saveCountry } from './country';
import { addFavorite, isFavorite, loadFavorites, removeFavorite, saveFavorites, snapshotOf, type Favorite } from './favorites';
import type { GameResult } from '../services/grouping';
import { getAppStorage } from './storage';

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
