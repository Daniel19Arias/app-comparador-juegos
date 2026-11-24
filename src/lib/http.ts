import { Platform } from 'react-native';
import { StoreError } from '../stores/errors';
import type { StoreId } from '../stores/types';

// En la versión web el navegador bloquea (CORS) las APIs de las tiendas.
// Si hay URL de proxy configurada, las peticiones web pasan por la Edge Function `store-proxy`.
const PROXY_URL = process.env.EXPO_PUBLIC_STORE_PROXY_URL;
// Clave anónima de Supabase (pública por diseño): el proxy la exige en la cabecera `apikey`.
const PROXY_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** fetch que enruta por el proxy solo en web; en móvil nativo va directo. */
export function storeFetch(url: string, init?: RequestInit): Promise<Response> {
  if (Platform.OS === 'web' && PROXY_URL) {
    const headers = new Headers(init?.headers);
    if (PROXY_KEY) headers.set('apikey', PROXY_KEY);
    return fetch(`${PROXY_URL}?url=${encodeURIComponent(url)}`, { ...init, headers });
  }
  return fetch(url, init);
}

/** Como storeFetch pero lanza StoreError: network si falla la conexión, http si !res.ok, parse si el JSON es inválido. */
export async function storeFetchJson(store: StoreId, url: string, init?: RequestInit): Promise<unknown> {
  let res: Response;
  try {
    res = await storeFetch(url, init);
  } catch (e) {
    // Una cancelación no es un fallo de la tienda: se propaga tal cual.
    if (init?.signal?.aborted) throw e;
    throw new StoreError('network', store);
  }
  if (!res.ok) throw new StoreError('http', store, `${store}: HTTP ${res.status}`);
  try {
    return await res.json();
  } catch {
    throw new StoreError('parse', store, `${store}: JSON inválido`);
  }
}
