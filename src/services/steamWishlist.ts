import { storeFetchJson } from '../lib/http';
import { favoriteFromSteam, parseAppName, parseOwnedGames, parseWishlistAppIds } from '../features/steamWishlist';
import type { Favorite } from '../features/favorites';

export type ImportResult = { ok: true; favorites: Favorite[] } | { ok: false; reason: 'private' | 'network' };

/** Lista de deseos pública de Steam -> favoritos. Nunca lanza. Perfil privado o vacío => 'private'. */
export async function importSteamWishlist(steamId: string, signal?: AbortSignal): Promise<ImportResult> {
  try {
    const list = await storeFetchJson('steam', `https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=${steamId}`, { signal });
    const ids = parseWishlistAppIds(list);
    if (!ids || ids.length === 0) return { ok: false, reason: 'private' };
    const out: Favorite[] = [];
    for (let i = 0; i < ids.length; i += 5) {
      const batch = await Promise.allSettled(
        ids.slice(i, i + 5).map(async (id) => {
          const d = await storeFetchJson('steam', `https://store.steampowered.com/api/appdetails?appids=${id}&filters=basic&l=spanish`, { signal });
          const name = parseAppName(d, id);
          return name ? favoriteFromSteam(id, name) : null;
        }),
      );
      for (const r of batch) if (r.status === 'fulfilled' && r.value) out.push(r.value);
    }
    return out.length ? { ok: true, favorites: out } : { ok: false, reason: 'network' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

export type LibraryResult = { ok: true; titles: string[] } | { ok: false; reason: 'private' | 'network' };

/** Biblioteca de Steam (nombres). La clave solo se usa en esta petición (cabecera `x-steam-key`, fuera de la URL del proxy): la app no la guarda. */
export async function importSteamLibrary(steamId: string, apiKey: string, signal?: AbortSignal): Promise<LibraryResult> {
  try {
    const url = `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?steamid=${steamId}&include_appinfo=1&format=json`;
    const titles = parseOwnedGames(await storeFetchJson('steam', url, { signal, headers: { 'x-steam-key': apiKey.trim() } }));
    return titles && titles.length ? { ok: true, titles } : { ok: false, reason: 'private' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}
