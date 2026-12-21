import { storeFetchJson } from '../lib/http';
import { isGameAppDetails, parseTopSellers, type TopSeller } from '../features/topSellers';
import { isCountryCode } from '../features/country';

/** Más vendidos de Steam para un país, SOLO videojuegos (se comprueba cada uno en `appdetails`; si no se puede, se omite); nunca lanza (si falla, [] y la sección no se muestra). */
export async function fetchTopSellers(country: string, signal?: AbortSignal): Promise<TopSeller[]> {
  if (!isCountryCode(country)) return [];
  try {
    const json = await storeFetchJson('steam', `https://store.steampowered.com/api/featuredcategories?cc=${country}&l=spanish`, { signal });
    const candidates = parseTopSellers(json);
    const isGame = await Promise.all(candidates.map((g) =>
      storeFetchJson('steam', `https://store.steampowered.com/api/appdetails?appids=${g.id}&filters=basic&cc=${country}`, { signal })
        .then((d) => isGameAppDetails(d, g.id))
        .catch(() => false)));
    return candidates.filter((_, i) => isGame[i]);
  } catch {
    return [];
  }
}
