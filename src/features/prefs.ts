import type { FavoritesStorage } from './favorites';
import type { SortMode } from './filters';

/** Preferencias de la lista que se recuerdan entre sesiones (las tiendas elegidas no: pertenecen a cada búsqueda). */
export interface ListPrefs {
  sort: SortMode;
  hideExtras: boolean;
}

export const PREFS_KEY = 'listprefs.v1';
export const DEFAULT_PREFS: ListPrefs = { sort: 'relevance', hideExtras: false };

const SORTS: SortMode[] = ['relevance', 'price', 'savings'];

export function parsePrefs(raw: unknown): ListPrefs {
  try {
    const o = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!o || typeof o !== 'object') return DEFAULT_PREFS;
    const r = o as Record<string, unknown>;
    return {
      sort: SORTS.includes(r.sort as SortMode) ? (r.sort as SortMode) : DEFAULT_PREFS.sort,
      hideExtras: r.hideExtras === true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export async function loadPrefs(storage: FavoritesStorage): Promise<ListPrefs> {
  try {
    return parsePrefs(await storage.getItem(PREFS_KEY));
  } catch {
    return DEFAULT_PREFS;
  }
}

export async function savePrefs(storage: FavoritesStorage, prefs: ListPrefs): Promise<boolean> {
  try {
    await storage.setItem(PREFS_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}
