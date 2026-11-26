import type { FavoritesStorage } from './favorites';

export const SEARCHES_KEY = 'searches.v1';
export const MAX_SEARCHES = 20;

/** Lee el historial guardado (más reciente primero); nunca lanza. */
export function parseSearches(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter((q): q is string => typeof q === 'string' && q.trim().length >= 2).slice(0, MAX_SEARCHES);
  } catch {
    return [];
  }
}

/** Añade al principio sin repetir (ignora mayúsculas y espacios sobrantes). */
export function addSearch(list: string[], query: string): string[] {
  const q = query.trim().replace(/\s+/g, ' ');
  if (q.length < 2) return list;
  // Al teclear se buscan «gt», «gta», «gta 6»: la versión más completa sustituye a sus prefijos.
  const low = q.toLowerCase();
  const rest = list.filter((x) => !low.startsWith(x.toLowerCase()));
  return [q, ...rest].slice(0, MAX_SEARCHES);
}

export async function loadSearches(storage: FavoritesStorage): Promise<string[]> {
  try {
    return parseSearches(await storage.getItem(SEARCHES_KEY));
  } catch {
    return [];
  }
}

export async function saveSearches(storage: FavoritesStorage, list: string[]): Promise<boolean> {
  try {
    await storage.setItem(SEARCHES_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
