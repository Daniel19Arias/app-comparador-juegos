import { useEffect, useRef, useState } from 'react';
import type { Deal } from './deals';
import type { FreeGame } from './freeGames';
import type { Release } from './releases';
import type { TopSeller } from './topSellers';
import { useRegularPrices } from './useRegularPrices';
import { useCountry } from './useStoredState';
import { fetchAllDeals, fetchTopDeals } from '../services/deals';
import { fetchFreeGamesResult } from '../services/freeGames';
import { fetchReleasesResult } from '../services/releases';
import { fetchTopSellers } from '../services/topSellers';

type Loaded<T> = { data: T; failed: boolean };

/** Minutos que vale una lectura: al volver a una página sus datos salen al momento, sin volver a pedirlos. */
const TTL_MS = 10 * 60_000;
const cache = new Map<string, { at: number; data: unknown }>();
const pending = new Map<string, Promise<Loaded<unknown>>>();

function fresh<T>(key: string): T | null {
  const hit = cache.get(key);
  return hit && Date.now() - hit.at < TTL_MS ? (hit.data as T) : null;
}

/** Una sola petición aunque la pidan varias partes de la página. Los fallos no se guardan. */
function request<T>(key: string, load: () => Promise<Loaded<T>>): Promise<Loaded<T>> {
  const running = pending.get(key);
  if (running) return running as Promise<Loaded<T>>;
  const p = load().then((r) => {
    if (!r.failed) cache.set(key, { at: Date.now(), data: r.data });
    return r;
  }).finally(() => pending.delete(key));
  pending.set(key, p);
  return p;
}

export interface Feed<T> {
  /** null = cargando (o fallo, si `failed`). */
  data: T | null;
  failed: boolean;
  retry: () => void;
}

function useFeed<T>(key: string, load: () => Promise<Loaded<T>>): Feed<T> {
  const loader = useRef(load);
  loader.current = load;
  const [state, setState] = useState<{ key: string; data: T | null; failed: boolean }>(() => ({ key, data: fresh<T>(key), failed: false }));
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const hit = fresh<T>(key);
    setState({ key, data: hit, failed: false });
    if (hit !== null) return;
    let alive = true;
    void request(key, () => loader.current()).then((r) => {
      if (alive) setState({ key, data: r.failed ? null : r.data, failed: r.failed });
    });
    return () => { alive = false; };
  }, [key, turn]);
  const now = state.key === key ? state : { data: fresh<T>(key), failed: false }; // al cambiar de país no se ven los datos del anterior
  return { data: now.data, failed: now.failed, retry: () => { cache.delete(key); setTurn((n) => n + 1); } };
}

const deals = (r: { deals: Deal[]; failed: boolean }): Loaded<Deal[]> => ({ data: r.deals, failed: r.failed });

/** Candidatas a la portada (petición pequeña). */
export const useTopDeals = (country: string): Feed<Deal[]> => useFeed(`top|${country}`, () => fetchTopDeals(country).then(deals));
/** Todas las ofertas vigentes del país. */
export const useAllDeals = (country: string): Feed<Deal[]> => useFeed(`all|${country}`, () => fetchAllDeals(country).then(deals));
export const useTopSellers = (country: string): Feed<TopSeller[]> => useFeed(`sellers|${country}`, () => fetchTopSellers(country).then((data) => ({ data, failed: false })));
export const useReleases = (): Feed<Release[]> => useFeed('releases', () => fetchReleasesResult().then((r) => ({ data: r.releases, failed: r.failed })));

/** Juegos gratis vigentes. Si alguno termina con la página abierta, deja de salir. */
export function useFreeGames(): Feed<FreeGame[]> {
  const feed = useFeed('free', () => fetchFreeGamesResult().then((r) => ({ data: r.games, failed: r.failed })));
  const [country] = useCountry();
  const games = useRegularPrices(feed.data, country);
  const now = Date.now();
  return { ...feed, data: games?.filter((g) => g.endsAt == null || g.endsAt > now) ?? null };
}
