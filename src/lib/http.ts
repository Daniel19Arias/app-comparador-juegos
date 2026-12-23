import { Platform } from 'react-native';
import { StoreError } from '../stores/errors';
import type { StoreId } from '../stores/types';
import { createAbortError } from './abort';

// En la versión web el navegador bloquea (CORS) las APIs de las tiendas.
// Si hay URL de proxy configurada, las peticiones pasan por la Edge Function `store-proxy` (web y app nativa:
// directo desde el móvil algunas tiendas, p. ej. Epic, devuelven un desafío anti-bot y no salen resultados).
const PROXY_URL = process.env.EXPO_PUBLIC_STORE_PROXY_URL;
// Clave anónima de Supabase (pública por diseño): el proxy la exige en la cabecera `apikey`.
const PROXY_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Respuestas del proxy que en el móvil merece la pena repetir sin él: la tienda ha limitado o bloqueado al servidor, o el proxy ha fallado. */
const proxyIsStuck = (status: number): boolean => status === 403 || status === 429 || status >= 500;

/** fetch que enruta por el proxy si hay URL configurada; sin ella (scripts de Node, tests) va directo. */
export async function storeFetch(url: string, init?: RequestInit): Promise<Response> {
  if (!PROXY_URL) return directFetch(url, init);
  const headers = new Headers(init?.headers);
  if (PROXY_KEY) headers.set('apikey', PROXY_KEY);
  const res = await fetch(`${PROXY_URL}?url=${encodeURIComponent(url)}`, { ...init, headers });
  // Todos comparten la IP del proxy: si Steam lo limita, sus juegos «desaparecen». El móvil (sin CORS) puede preguntar él mismo.
  if (Platform.OS === 'web' || !proxyIsStuck(res.status)) return res;
  const direct = await directFetch(url, init).catch(() => null);
  if (init?.signal?.aborted) throw createAbortError();
  return direct?.ok ? direct : res;
}

/** Petición a la tienda sin pasar por el proxy. */
function directFetch(url: string, init?: RequestInit): Promise<Response> {
  // La clave de Steam no tiene cabecera que la lleve: va en la URL, como exige la API.
  const steamKey = new Headers(init?.headers).get('x-steam-key');
  if (!steamKey) return fetch(url, init);
  const headers = new Headers(init?.headers);
  headers.delete('x-steam-key');
  const u = new URL(url);
  u.searchParams.set('key', steamKey);
  return fetch(u.toString(), { ...init, headers });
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
