import type { FavoritesStorage } from './favorites';

/** Juegos que el usuario ya tiene (claves). Solo en este dispositivo; sirve para no avisar de lo ya comprado. */
export const OWNED_KEY = 'owned.v1';
export const MAX_OWNED = 500;

export function parseOwned(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return [...new Set(data.filter((k): k is string => typeof k === 'string' && k.length > 0))].slice(0, MAX_OWNED);
  } catch {
    return [];
  }
}

export const toggleOwned = (list: string[], key: string): string[] =>
  list.includes(key) ? list.filter((k) => k !== key) : [key, ...list].slice(0, MAX_OWNED);

export async function loadOwned(storage: FavoritesStorage): Promise<string[]> {
  try {
    return parseOwned(await storage.getItem(OWNED_KEY));
  } catch {
    return [];
  }
}

export async function saveOwned(storage: FavoritesStorage, list: string[]): Promise<boolean> {
  try {
    await storage.setItem(OWNED_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
