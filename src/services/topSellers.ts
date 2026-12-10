import { storeFetchJson } from '../lib/http';
import { parseTopSellers, type TopSeller } from '../features/topSellers';
import { isCountryCode } from '../features/country';

/** Más vendidos de Steam para un país; nunca lanza (si falla, [] y la sección no se muestra). */
export async function fetchTopSellers(country: string, signal?: AbortSignal): Promise<TopSeller[]> {
  if (!isCountryCode(country)) return [];
  try {
    const json = await storeFetchJson('steam', `https://store.steampowered.com/api/featuredcategories?cc=${country}&l=spanish`, { signal });
    return parseTopSellers(json);
  } catch {
    return [];
  }
}
