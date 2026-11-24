import { Platform } from 'react-native';
import { createMemoryStorage, createWebStorage, type FavoritesStorage, type WebStorageLike } from './favorites';

let instance: FavoritesStorage | null = null;

function webStore(): WebStorageLike | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined; // acceder a localStorage lanza con cookies bloqueadas
  }
}

/**
 * Almacenamiento de la app (favoritos y país).
 * - Web: localStorage (con try/catch por modo privado).
 * - Nativo: PROVISIONAL, solo en memoria; se pierde al cerrar la app. Para persistir de verdad,
 *   instalar @react-native-async-storage/async-storage y devolver aquí su instancia, que ya
 *   cumple la interfaz `FavoritesStorage`.
 */
export function getAppStorage(): FavoritesStorage {
  if (!instance) instance = Platform.OS === 'web' ? createWebStorage(webStore) : createMemoryStorage();
  return instance;
}
