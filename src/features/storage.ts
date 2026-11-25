import { Platform } from 'react-native';
import {
  createAsyncStorageAdapter,
  createMemoryStorage,
  createWebStorage,
  type AsyncStorageLike,
  type FavoritesStorage,
  type WebStorageLike,
} from './favorites';

let instance: FavoritesStorage | null = null;

function webStore(): WebStorageLike | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined; // acceder a localStorage lanza con cookies bloqueadas
  }
}

/** AsyncStorage solo en nativo (require perezoso: la web no lo carga). Si no está disponible, memoria. */
function nativeStorage(): FavoritesStorage {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-async-storage/async-storage') as { default?: AsyncStorageLike } & AsyncStorageLike;
    const as = mod.default ?? mod;
    if (typeof as.getItem === 'function' && typeof as.setItem === 'function') return createAsyncStorageAdapter(as);
  } catch {
    // sin módulo nativo (p. ej. build sin él): se cae a memoria
  }
  return createMemoryStorage();
}

/**
 * Almacenamiento de la app (favoritos, país, vista y avisos).
 * - Web: localStorage (con try/catch por modo privado).
 * - Nativo: AsyncStorage (persiste al cerrar la app).
 */
export function getAppStorage(): FavoritesStorage {
  if (!instance) instance = Platform.OS === 'web' ? createWebStorage(webStore) : nativeStorage();
  return instance;
}
