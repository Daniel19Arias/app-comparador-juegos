import { useEffect, useMemo, useRef, useState } from 'react';
import { announce, resultsAnnouncement } from '../lib/announce';
import { compareGame, type CompareResult } from '../services/compare';
import { rememberGames } from '../services/gameStore';
import { fetchHistoricLows } from '../services/priceHistory';
import { track } from '../services/track';
import { describeFailures } from './failures';
import { applyFilters, availableStores, DEFAULT_FILTERS, type FilterState } from './filters';
import { useListPrefs } from './useStoredState';

/** Letras mínimas para buscar. */
export const MIN_QUERY = 2;
const DEBOUNCE_MS = 400;

const isAbort = (e: unknown) => !!e && typeof e === 'object' && (e as { name?: string }).name === 'AbortError';

/**
 * Búsqueda de un juego en todas las tiendas mientras se escribe: espera a que se deje de teclear, cancela la anterior (un resultado
 * lento no pisa a uno más reciente), va entregando lo que responde cada tienda y aplica filtros y orden.
 * `onFound`: se llama con cada búsqueda que encuentra algo (para recordarla).
 */
export function useGameSearch(country: string, onFound: (query: string) => void) {
  const [q, setQ] = useState('');
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [gotPartial, setGotPartial] = useState(false); // ya hay resultados de alguna tienda aunque falten otras
  const [error, setError] = useState<string | null>(null);
  const [lows, setLows] = useState<Set<string>>(new Set());
  const [prefs, setPrefs] = useListPrefs();
  const [filters, setFiltersState] = useState<FilterState>(DEFAULT_FILTERS);

  // Orden y «ocultar extras» se recuerdan entre sesiones: al cargarlos se aplican, y al cambiarlos se guardan.
  useEffect(() => {
    setFiltersState((f) => (f.sort === prefs.sort && f.hideExtras === prefs.hideExtras ? f : { ...f, sort: prefs.sort, hideExtras: prefs.hideExtras }));
  }, [prefs]);
  const setFilters = (next: FilterState) => {
    if (next.sort !== filters.sort || next.hideExtras !== filters.hideExtras) setPrefs({ sort: next.sort, hideExtras: next.hideExtras });
    setFiltersState(next);
  };

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipDebounceFor = useRef<string | null>(null);
  const countryRef = useRef(country);
  countryRef.current = country;
  const foundRef = useRef(onFound);
  foundRef.current = onFound;

  const resultCountry = useRef(country); // país de los resultados que hay en pantalla
  async function run(query: string, cc: string = countryRef.current) {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setGotPartial(false);
    setError(null);
    try {
      track('search');
      const res = await compareGame(query, cc, ctrl.signal, undefined, undefined, (partial) => {
        if (ctrl.signal.aborted) return;
        resultCountry.current = cc;
        setResult(partial);
        setGotPartial(true);
      });
      if (ctrl.signal.aborted) return;
      resultCountry.current = cc;
      setResult(res);
      announce(resultsAnnouncement(res.games.length));
      if (res.games.length > 0) foundRef.current(query);
      // Las tiendas elegidas pertenecían a la búsqueda anterior.
      setFiltersState((f) => (f.stores.length || f.platform !== 'all' ? { ...f, stores: [], platform: 'all' } : f));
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
    if (query.length < MIN_QUERY) {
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

  // Cambiar de país relanza la búsqueda actual sin esperar.
  const firstCountry = useRef(true);
  useEffect(() => {
    if (firstCountry.current) {
      firstCountry.current = false;
      return;
    }
    const query = q.trim();
    if (query.length >= MIN_QUERY) {
      if (timerRef.current) clearTimeout(timerRef.current);
      run(query, country);
    }
  }, [country]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Mínimos registrados de lo que se ve: una petición por búsqueda; sin ella, simplemente no hay insignia.
  useEffect(() => {
    setLows(new Set());
    if (loading || !result || result.games.length === 0) return; // con la búsqueda a medias, esperar al final
    const ctrl = new AbortController();
    fetchHistoricLows(result.games, country, ctrl.signal).then((set) => { if (!ctrl.signal.aborted) setLows(set); });
    return () => ctrl.abort();
  }, [result, country, loading]);

  const games = useMemo(() => result?.games ?? [], [result]);
  const visible = useMemo(() => applyFilters(games, filters), [games, filters]);
  const stores = useMemo(() => availableStores(games), [games]);
  useEffect(() => { if (result && games.length > 0) rememberGames(games, Date.now(), { failed: result.failed, complete: !loading, country: resultCountry.current }); }, [games, result, loading]);

  /** Busca un título ya (sugerencias, enlaces), sin esperar a que se deje de teclear. */
  const searchNow = (title: string) => {
    skipDebounceFor.current = title.trim();
    setQ(title);
  };
  /** Repite la búsqueda de lo escrito. */
  const rerun = () => {
    const query = q.trim();
    if (query.length < MIN_QUERY) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    void run(query);
  };

  return {
    q, setQ, searchNow, rerun,
    result, loading, gotPartial, error,
    games, visible, stores, lows,
    filters, setFilters,
    failure: result ? describeFailures(result.failed) : null,
    /** Ninguna tienda respondió. */
    allFailed: !!result && result.games.length === 0 && result.failed.length > 0,
  };
}

export type GameSearch = ReturnType<typeof useGameSearch>;
