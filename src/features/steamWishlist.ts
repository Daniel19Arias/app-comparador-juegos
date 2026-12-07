import type { Favorite } from './favorites';
import { normalizeTitle } from '../services/grouping';

export const MAX_IMPORT = 40;

/** SteamID64 (17 dígitos que empiezan por 7656) a partir de un número o de una URL /profiles/<id>. Los alias /id/<nombre> no sirven. */
export function parseSteamId(input: string): string | null {
  const m = input.trim().match(/(?:^|\/profiles\/)(7656\d{13})(?:[/?#]|$)/);
  return m ? m[1] : null;
}

/** appids de IWishlistService/GetWishlist; null si la forma no es la esperada. */
export function parseWishlistAppIds(json: unknown): number[] | null {
  const items = (json as { response?: { items?: unknown } } | null)?.response?.items;
  if (items === undefined) return [];
  if (!Array.isArray(items)) return null;
  return items
    .map((i) => (i as { appid?: unknown })?.appid)
    .filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0)
    .slice(0, MAX_IMPORT);
}

/** Nombre de un appid según appdetails; null si no existe o no es un juego. */
export function parseAppName(json: unknown, appid: number): string | null {
  const e = (json as Record<string, { success?: boolean; data?: { name?: unknown; type?: unknown } }> | null)?.[String(appid)];
  if (!e?.success || typeof e.data?.name !== 'string' || !e.data.name.trim()) return null;
  if (typeof e.data.type === 'string' && e.data.type !== 'game') return null;
  return e.data.name.trim();
}

export const favoriteFromSteam = (appid: number, name: string): Favorite => ({
  key: normalizeTitle(name),
  title: name,
  imageUrl: `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`,
});

/** Nombres de la biblioteca (IPlayerService/GetOwnedGames con include_appinfo); null si no hay `games` (perfil privado). */
export function parseOwnedGames(json: unknown): string[] | null {
  const games = (json as { response?: { games?: unknown } } | null)?.response?.games;
  if (!Array.isArray(games)) return null;
  return games.map((g) => (g as { name?: unknown })?.name).filter((n): n is string => typeof n === 'string' && n.trim().length > 0);
}

/** Clave de Steam Web API: 32 caracteres hexadecimales. */
export const isSteamApiKey = (k: string): boolean => /^[0-9A-Fa-f]{32}$/.test(k.trim());
