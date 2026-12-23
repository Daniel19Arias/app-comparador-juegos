import { sameGame } from '../services/grouping';
import { track } from '../services/track';
import { announce } from '../lib/announce';
import { setAlertBadge } from './badgeStore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { COUNTRY_KEY, DEFAULT_COUNTRY, loadCountry, saveCountry } from './country';
import { addFavorite, isFavorite, loadFavorites, removeFavorite, saveFavorites, snapshotOf, type Favorite } from './favorites';
import type { GameResult } from '../services/grouping';
import { getAppStorage } from './storage';
import { DEFAULT_PREFS, loadPrefs, savePrefs, type ListPrefs } from './prefs';
import { DEFAULT_VIEW_MODE, loadViewMode, saveViewMode, type ViewMode } from './viewMode';
import { useRegularPrices } from './useRegularPrices';
import { fetchFreeGamesResult } from '../services/freeGames';
import type { FreeGame } from './freeGames';
import { loadAlerts, removeAlert, saveAlerts, upsertAlert, type AlertHit, type PriceAlert } from './alerts';
import { isOwnedIn, addOwned, loadOwned, saveOwned, toggleOwned } from './owned';
import { checkAlerts } from '../services/alerts';
import { addSearch, loadSearches, saveSearches, SEARCHES_KEY } from './searches';
import type { Profile } from './featured';
import { useSyncTick } from '../services/sync';
import { publishLive, subscribeLive } from './liveData';
import { FAVORITES_KEY } from './favorites';
import { ALERTS_KEY } from './alerts';
import { OWNED_KEY } from './owned';

/** Favoritos locales: carga al montar y guarda en cada cambio (si falla, sigue en memoria). */
export function useFavorites() {
  const [list, setList] = useState<Favorite[]>([]);
  const listRef = useRef<Favorite[]>([]);
  const touched = useRef(false);
  const syncTick = useSyncTick();
  const me = useRef({}).current;
  useEffect(() => subscribeLive(FAVORITES_KEY, (v, from) => {
    if (from === me) return;
    listRef.current = v as Favorite[];
    setList(v as Favorite[]);
  }), [me]);

  useEffect(() => {
    let alive = true;
    if (syncTick > 0) touched.current = false; // la sincronización trajo datos nuevos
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
  }, [syncTick]);

  const commit = useCallback((next: Favorite[]) => {
    touched.current = true;
    listRef.current = next;
    setList(next);
    void saveFavorites(getAppStorage(), next);
    publishLive(FAVORITES_KEY, next, me);
  }, [me]);

  const toggle = useCallback(
    (fav: Favorite) => {
      const cur = listRef.current;
      const was = isFavorite(cur, fav.key);
      if (!was) track('favorite_add');
      commit(was ? removeFavorite(cur, fav.key) : addFavorite(cur, fav));
      announce(was ? `${fav.title} quitado de favoritos` : `${fav.title} añadido a favoritos`);
    },
    [commit],
  );
  const toggleGame = useCallback((g: GameResult) => toggle(snapshotOf(g)), [toggle]);
  const remove = useCallback((key: string) => commit(removeFavorite(listRef.current, key)), [commit]);

  /** Añade varios (sin duplicar); devuelve cuántos eran nuevos. */
  const addMany = useCallback((favs: Favorite[]): number => {
    const before = listRef.current;
    const next = favs.reduce((acc, f) => addFavorite(acc, f), before);
    commit(next);
    return next.filter((f) => !before.some((b) => b.key === f.key)).length;
  }, [commit]);

  return { favorites: list, toggle, toggleGame, remove, addMany, has: (key: string) => isFavorite(list, key) };
}

/** País elegido, persistido y compartido en vivo: cambiarlo en un sitio (cabecera, Ajustes) lo cambia en todas las pantallas abiertas. */
export function useCountry() {
  const [country, setCountryState] = useState(DEFAULT_COUNTRY);
  const touched = useRef(false);
  const syncTick = useSyncTick();
  const me = useRef({}).current;
  useEffect(() => subscribeLive(COUNTRY_KEY, (v, from) => {
    if (from === me) return;
    touched.current = true;
    setCountryState(v as string);
  }), [me]);
  useEffect(() => {
    let alive = true;
    if (syncTick > 0) touched.current = false;
    loadCountry(getAppStorage()).then((c) => {
      if (alive && !touched.current) setCountryState(c);
    });
    return () => {
      alive = false;
    };
  }, [syncTick]);
  const setCountry = useCallback((code: string) => {
    touched.current = true;
    setCountryState(code);
    void saveCountry(getAppStorage(), code);
    publishLive(COUNTRY_KEY, code, me);
  }, [me]);
  return [country, setCountry] as const;
}

/** Modo de vista de resultados (rejilla / lista), persistido igual que el país. */
export function useViewMode() {
  const [mode, setModeState] = useState<ViewMode>(DEFAULT_VIEW_MODE);
  const touched = useRef(false);
  const syncTick = useSyncTick();
  useEffect(() => {
    let alive = true;
    if (syncTick > 0) touched.current = false;
    loadViewMode(getAppStorage()).then((m) => {
      if (alive && !touched.current) setModeState(m);
    });
    return () => {
      alive = false;
    };
  }, [syncTick]);
  const setMode = useCallback((m: ViewMode) => {
    touched.current = true;
    setModeState(m);
    void saveViewMode(getAppStorage(), m);
  }, []);
  return [mode, setMode] as const;
}

export type FreeStatus = 'loading' | 'ready' | 'error';

/**
 * Juegos gratis vigentes (una carga al abrir; no dependen del país). `status` distingue «cargando» y «fallo» de «confirmado»:
 * solo con `ready` y lista vacía se puede decir que no hay ningún gratis.
 */
export function useFreeGamesState(reload = 0): { games: FreeGame[]; status: FreeStatus } {
  const [state, setState] = useState<{ games: FreeGame[]; status: FreeStatus }>({ games: [], status: 'loading' });
  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => (s.status === 'error' ? { games: [], status: 'loading' } : s));
    fetchFreeGamesResult(ctrl.signal).then((r) => {
      if (ctrl.signal.aborted) return;
      // Un fallo al recargar no borra lo que ya estaba confirmado.
      setState((s) => (r.failed ? (s.status === 'ready' ? s : { games: [], status: 'error' }) : { games: r.games, status: 'ready' }));
    });
    return () => ctrl.abort();
  }, [reload]);
  const [country] = useCountry();
  const games = useRegularPrices(state.games, country);
  return { games, status: state.status };
}

/** Alertas de precio locales + las ya cumplidas (se comprueban una vez al abrir y al cambiar de país). */
export function useAlerts(country: string) {
  const [list, setList] = useState<PriceAlert[]>([]);
  const [hits, setHits] = useState<AlertHit[]>([]);
  const listRef = useRef<PriceAlert[]>([]);
  const touched = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const syncTick = useSyncTick();
  const me = useRef({}).current;
  useEffect(() => subscribeLive(ALERTS_KEY, (v, from) => {
    if (from === me) return;
    listRef.current = v as PriceAlert[];
    setList(v as PriceAlert[]);
  }), [me]);

  useEffect(() => {
    let alive = true;
    if (syncTick > 0) touched.current = false;
    loadAlerts(getAppStorage()).then((saved) => {
      if (!alive) return;
      if (!touched.current) { listRef.current = saved; setList(saved); }
      setLoaded(true);
    });
    return () => { alive = false; };
  }, [syncTick]);

  useEffect(() => {
    if (!loaded) return;
    const ctrl = new AbortController();
    // Lo que ya tienes no avisa.
    loadOwned(getAppStorage())
      .then((owned) => checkAlerts(listRef.current.filter((a) => !isOwnedIn(owned, a.key)), country, ctrl.signal))
      .then((h) => { if (!ctrl.signal.aborted) setHits(h); });
    return () => ctrl.abort();
  }, [loaded, country]);

  useEffect(() => { setAlertBadge(hits.length); }, [hits]);

  const set = useCallback((a: PriceAlert) => {
    touched.current = true;
    track('alert_save');
    const next = upsertAlert(listRef.current, a);
    listRef.current = next;
    setList(next);
    void saveAlerts(getAppStorage(), next);
    publishLive(ALERTS_KEY, next, me);
  }, [me]);
  const clear = useCallback((key: string) => {
    touched.current = true;
    const next = removeAlert(listRef.current, key);
    listRef.current = next;
    setList(next);
    setHits((h) => h.filter((x) => !sameGame(x.alert.key, key)));
    void saveAlerts(getAppStorage(), next);
    publishLive(ALERTS_KEY, next, me);
  }, [me]);

  return { alerts: list, hits, set, clear, get: (key: string) => list.find((a) => sameGame(a.key, key)) };
}

/** Solo la lista de avisos (sin consultar precios), al día con lo que se cambie en otras pantallas. */
export function useAlertList(): { alerts: PriceAlert[]; clear: (key: string) => void } {
  const [list, setList] = useState<PriceAlert[]>([]);
  const syncTick = useSyncTick();
  const me = useRef({}).current;
  useEffect(() => subscribeLive(ALERTS_KEY, (v, from) => { if (from !== me) setList(v as PriceAlert[]); }), [me]);
  useEffect(() => {
    let alive = true;
    void loadAlerts(getAppStorage()).then((saved) => { if (alive) setList(saved); });
    return () => { alive = false; };
  }, [syncTick]);
  const clear = useCallback((key: string) => {
    const next = removeAlert(list, key);
    setList(next);
    void saveAlerts(getAppStorage(), next);
    publishLive(ALERTS_KEY, next, me);
  }, [list, me]);
  return { alerts: list, clear };
}

/** Historial de búsquedas local (solo este dispositivo): se usa para elegir el juego destacado en Novedades. */
export function useRecentSearches() {
  const [recent, setRecent] = useState<string[]>([]);
  const listRef = useRef<string[]>([]);
  const touched = useRef(false);
  const syncTick = useSyncTick();
  const me = useRef({}).current;
  useEffect(() => subscribeLive(SEARCHES_KEY, (v, from) => {
    if (from === me) return;
    listRef.current = v as string[];
    setRecent(v as string[]);
  }), [me]);
  useEffect(() => {
    let alive = true;
    if (syncTick > 0) touched.current = false;
    loadSearches(getAppStorage()).then((saved) => {
      if (alive && !touched.current) { listRef.current = saved; setRecent(saved); }
    });
    return () => { alive = false; };
  }, [syncTick]);
  const record = useCallback((query: string) => {
    touched.current = true;
    const next = addSearch(listRef.current, query);
    if (next === listRef.current) return;
    listRef.current = next;
    setRecent(next);
    void saveSearches(getAppStorage(), next);
    publishLive(SEARCHES_KEY, next, me);
  }, [me]);
  const clear = useCallback(() => {
    touched.current = true;
    listRef.current = [];
    setRecent([]);
    void saveSearches(getAppStorage(), []);
    publishLive(SEARCHES_KEY, [], me);
  }, [me]);
  return { recent, record, clear };
}

/** Lo que el usuario ha guardado o buscado (favoritos, avisos, búsquedas), leído una vez; null mientras carga. */
export function useProfile(): Profile | null {
  const [profile, setProfile] = useState<Profile | null>(null);
  useEffect(() => {
    let alive = true;
    const storage = getAppStorage();
    Promise.all([loadFavorites(storage), loadAlerts(storage), loadSearches(storage)]).then(([f, a, q]) => {
      if (alive) setProfile({ favorites: f.map((x) => x.title), alerts: a.map((x) => x.title), searches: q });
    });
    return () => { alive = false; };
  }, []);
  return profile;
}

/** Orden y «ocultar extras» recordados entre sesiones. `set` guarda; `value` es lo último cargado o elegido. */
export function useListPrefs(): [ListPrefs, (p: ListPrefs) => void] {
  const [prefs, setState] = useState<ListPrefs>(DEFAULT_PREFS);
  const touched = useRef(false);
  const syncTick = useSyncTick();
  useEffect(() => {
    let alive = true;
    if (syncTick > 0) touched.current = false;
    loadPrefs(getAppStorage()).then((p) => {
      if (alive && !touched.current) setState(p);
    });
    return () => {
      alive = false;
    };
  }, [syncTick]);
  const set = useCallback((p: ListPrefs) => {
    touched.current = true;
    setState(p);
    void savePrefs(getAppStorage(), p);
  }, []);
  return [prefs, set];
}

/** ¿Hay conexión? En nativo se da por buena (no hay eventos de red en el entorno base). */
export function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function' || typeof navigator === 'undefined') return;
    const update = () => setOnline(navigator.onLine !== false);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

/** Juegos marcados como «ya lo tengo» (solo en este dispositivo). */
export function useOwned() {
  const [list, setList] = useState<string[]>([]);
  const listRef = useRef<string[]>([]);
  const touched = useRef(false);
  const syncTick = useSyncTick();
  const me = useRef({}).current;
  useEffect(() => subscribeLive(OWNED_KEY, (v, from) => {
    if (from === me) return;
    listRef.current = v as string[];
    setList(v as string[]);
  }), [me]);
  useEffect(() => {
    let alive = true;
    if (syncTick > 0) touched.current = false;
    loadOwned(getAppStorage()).then((saved) => {
      if (alive && !touched.current) { listRef.current = saved; setList(saved); }
    });
    return () => { alive = false; };
  }, [syncTick]);
  const toggle = useCallback((key: string) => {
    touched.current = true;
    const next = toggleOwned(listRef.current, key);
    listRef.current = next;
    setList(next);
    void saveOwned(getAppStorage(), next);
    publishLive(OWNED_KEY, next, me);
  }, [me]);
  /** Marca varios juegos como tenidos; devuelve cuántos eran nuevos. */
  const addMany = useCallback((keys: string[]): number => {
    touched.current = true;
    const { list: next, added } = addOwned(listRef.current, keys);
    listRef.current = next;
    setList(next);
    void saveOwned(getAppStorage(), next);
    publishLive(OWNED_KEY, next, me);
    return added;
  }, [me]);
  return { owned: list, addMany, isOwned: (key: string) => isOwnedIn(list, key), toggle };
}
