import upcomingJson from '../../data/upcoming.json';
import type { Favorite } from '../features/favorites';
import { favoriteHits, launchedFavorites, pickFavorites, type FavHit, type Launch } from '../features/favAlerts';
import { parseUpcomingList } from '../features/releases';
import { compareGame } from './compare';
import type { GameResult } from './grouping';
import { fetchHistoricLows } from './priceHistory';
import { fetchReleases } from './releases';

/** Consulta (con la caché de `compareGame`) los primeros favoritos y devuelve los que cumplen mínimo o descuento. Nunca lanza. */
export async function checkFavorites(favs: Favorite[], owned: string[], country: string, signal?: AbortSignal): Promise<FavHit[]> {
  const picked = pickFavorites(favs, owned);
  const games = new Map<string, GameResult>();
  for (const f of picked) {
    try {
      const res = await compareGame(f.title, country, signal);
      const g = res.games.find((x) => x.key === f.key) ?? res.games[0];
      if (g) games.set(f.key, g);
    } catch { /* sin precio para este favorito */ }
  }
  let lows = new Set<string>();
  try { lows = await fetchHistoricLows([...games.values()], country, signal); } catch { /* sin historial: solo descuento */ }
  return favoriteHits(picked, games, lows);
}

/** Favoritos que han pasado de próximos a lanzados (tiendas + lista manual). Nunca lanza. */
export async function checkLaunches(favs: Favorite[], owned: string[], signal?: AbortSignal): Promise<Launch[]> {
  if (!favs.length) return [];
  try {
    const stores = await fetchReleases(signal);
    return launchedFavorites(favs, owned, [...parseUpcomingList(upcomingJson), ...stores]);
  } catch {
    return [];
  }
}
