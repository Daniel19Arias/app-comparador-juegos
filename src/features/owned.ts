import { sameGame } from '../services/grouping';
import type { FavoritesStorage } from './favorites';
import { normalizeTitle } from '../services/grouping';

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

export const isOwnedIn = (list: string[], key: string): boolean => list.some((k) => sameGame(k, key));

export const toggleOwned = (list: string[], key: string): string[] =>
  isOwnedIn(list, key) ? list.filter((k) => !sameGame(k, key)) : [key, ...list].slice(0, MAX_OWNED);

/** Añade claves sin duplicar; devuelve la lista y cuántas eran nuevas. */
export function addOwned(list: string[], keys: string[]): { list: string[]; added: number } {
  const seen = new Set(list);
  const fresh = [...new Set(keys)].filter((k) => k && !seen.has(k));
  return { list: [...fresh, ...list].slice(0, MAX_OWNED), added: Math.min(fresh.length, MAX_OWNED) };
}

/** Un título por línea (o separados por coma/punto y coma) -> claves de juego; ignora líneas vacías y muy largas. */
export function parseTitleList(text: string): string[] {
  return [...new Set(text.split(/[\n;,]+/).map((t) => t.trim()).filter((t) => t.length > 0 && t.length <= 120).map(normalizeTitle).filter(Boolean))];
}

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

/** Título legible a partir de la clave guardada («hollow knight» → «Hollow Knight»), para los juegos que no están en nuestra lista. */
export const titleFromKey = (key: string): string => key.replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase());
