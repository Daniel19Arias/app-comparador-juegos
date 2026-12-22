import { sameGame } from '../services/grouping';
import type { GameResult } from '../services/grouping';

/**
 * Almacenamiento clave-valor asíncrono. Misma forma que AsyncStorage, para poder sustituir la
 * implementación nativa más adelante sin tocar la lógica.
 */
export interface FavoritesStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

/** Snapshot mínimo para mostrar un favorito sin volver a buscar. */
export interface Favorite {
  key: string;
  title: string;
  imageUrl?: string;
}

export const FAVORITES_KEY = 'favorites.v1';
export const MAX_FAVORITES = 100;

export const snapshotOf = (g: Pick<GameResult, 'key' | 'title' | 'imageUrl'>): Favorite => ({
  key: g.key,
  title: g.title,
  ...(g.imageUrl ? { imageUrl: g.imageUrl } : {}),
});

/** Lee el JSON guardado descartando entradas inválidas; nunca lanza. */
export function parseFavorites(raw: string | null): Favorite[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    const out: Favorite[] = [];
    for (const item of data) {
      if (!item || typeof item !== 'object') continue;
      const { key, title, imageUrl } = item as Record<string, unknown>;
      if (typeof key !== 'string' || typeof title !== 'string' || !key || seen.has(key)) continue;
      seen.add(key);
      out.push({ key, title, ...(typeof imageUrl === 'string' && imageUrl ? { imageUrl } : {}) });
    }
    return out.slice(0, MAX_FAVORITES);
  } catch {
    return [];
  }
}

export const isFavorite = (list: Favorite[], key: string): boolean => list.some((f) => sameGame(f.key, key));

/** Añade al principio (lo más reciente primero); si ya existe, no duplica. */
export function addFavorite(list: Favorite[], fav: Favorite): Favorite[] {
  if (isFavorite(list, fav.key)) return list;
  return [fav, ...list].slice(0, MAX_FAVORITES);
}

export const removeFavorite = (list: Favorite[], key: string): Favorite[] =>
  isFavorite(list, key) ? list.filter((f) => !sameGame(f.key, key)) : list;

export const toggleFavorite = (list: Favorite[], fav: Favorite): Favorite[] =>
  isFavorite(list, fav.key) ? removeFavorite(list, fav.key) : addFavorite(list, fav);

export async function loadFavorites(storage: FavoritesStorage): Promise<Favorite[]> {
  try {
    return parseFavorites(await storage.getItem(FAVORITES_KEY));
  } catch {
    return [];
  }
}

/** Devuelve false si no se pudo guardar (modo privado, cuota...); la UI sigue funcionando en memoria. */
export async function saveFavorites(storage: FavoritesStorage, list: Favorite[]): Promise<boolean> {
  try {
    await storage.setItem(FAVORITES_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** Almacenamiento en memoria: se pierde al cerrar la app. */
export function createMemoryStorage(): FavoritesStorage {
  const data = new Map<string, string>();
  return {
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, v) => {
      data.set(k, v);
    },
  };
}

/** Subconjunto de la API Storage del navegador que usamos. */
export interface WebStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** localStorage envuelto: acceder a él puede lanzar (modo privado, cookies bloqueadas). */
export function createWebStorage(getStore: () => WebStorageLike | undefined): FavoritesStorage {
  return {
    getItem: async (k) => {
      const st = getStore();
      return st ? st.getItem(k) : null;
    },
    setItem: async (k, v) => {
      const st = getStore();
      if (!st) throw new Error('Almacenamiento no disponible');
      st.setItem(k, v);
    },
  };
}

/** Subconjunto de AsyncStorage que usamos (mismas firmas que @react-native-async-storage). */
export interface AsyncStorageLike {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

/**
 * Persistencia nativa: delega en AsyncStorage. Si una lectura falla se comporta como "vacío";
 * si una escritura falla, lanza (los `save*` ya lo capturan y la UI sigue en memoria).
 */
export function createAsyncStorageAdapter(storage: AsyncStorageLike): FavoritesStorage {
  return {
    getItem: async (k) => {
      try {
        return await storage.getItem(k);
      } catch {
        return null;
      }
    },
    setItem: (k, v) => storage.setItem(k, v),
  };
}
