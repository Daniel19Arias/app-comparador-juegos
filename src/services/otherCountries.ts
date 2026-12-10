import { steam } from '../stores/steam';
import { xbox } from '../stores/xbox';
import { playstation } from '../stores/playstation';
import type { StoreAdapter } from '../stores/types';
import { COUNTRIES } from '../features/country';
import { pickRegionalOffer, sortCountryPrices, type CountryPrice } from '../features/otherCountries';
import { createAbortError } from '../lib/abort';
import { LruCache } from './cache';
import type { GameResult } from './grouping';

/** Tiendas cuyo adaptador ya envía el país a la región (Steam `cc`, Xbox `market`, PlayStation `countryCode`). */
export const regionAdapters: StoreAdapter[] = [steam, xbox, playstation];

const cache = new LruCache<CountryPrice[]>();

export function clearOtherCountriesCache(): void {
  cache.clear();
}

/**
 * Precio del juego en cada país soportado. Una petición por (país, tienda) con allSettled: un fallo solo marca ese país/tienda.
 * Caché propia (no la de compareGame: aquí solo van 3 tiendas y contaminaría las búsquedas completas).
 */
export async function fetchCountryPrices(
  game: Pick<GameResult, 'key' | 'title'>,
  signal?: AbortSignal,
  adapters: StoreAdapter[] = regionAdapters,
  countries = COUNTRIES,
): Promise<CountryPrice[]> {
  if (signal?.aborted) throw createAbortError();
  const ck = `${game.key}|${adapters.map((a) => a.id).join(',')}`;
  const hit = cache.get(ck);
  if (hit) return hit;

  const list = await Promise.all(
    countries.map(async (c): Promise<CountryPrice> => {
      const settled = await Promise.allSettled(adapters.map((a) => a.search(game.title, c.code, signal)));
      const offers = settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
      const offer = pickRegionalOffer(offers, game.key, game.title);
      if (offer) return { code: c.code, name: c.name, status: 'ok', offer };
      const allFailed = settled.every((r) => r.status === 'rejected');
      return { code: c.code, name: c.name, status: allFailed ? 'error' : 'none' };
    }),
  );
  if (signal?.aborted) throw createAbortError();
  const sorted = sortCountryPrices(list);
  if (!sorted.some((c) => c.status === 'error')) cache.set(ck, sorted); // no se cachean fallos
  return sorted;
}
