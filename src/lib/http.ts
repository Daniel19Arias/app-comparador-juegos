import { Platform } from 'react-native';

// En la versión web el navegador bloquea (CORS) las APIs de las tiendas.
// Si hay URL de proxy configurada, las peticiones web pasan por la Edge Function `store-proxy`.
const PROXY_URL = process.env.EXPO_PUBLIC_STORE_PROXY_URL;

/** fetch que enruta por el proxy solo en web; en móvil nativo va directo. */
export function storeFetch(url: string, init?: RequestInit): Promise<Response> {
  if (Platform.OS === 'web' && PROXY_URL) {
    return fetch(`${PROXY_URL}?url=${encodeURIComponent(url)}`, init);
  }
  return fetch(url, init);
}
