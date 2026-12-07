import { isCountryCode } from '../features/country';
import { parseDeals, type Deal } from '../features/deals';

export const DEALS_TIMEOUT_MS = 6000;
const DEALS_LIMIT = 24;

/**
 * Ofertas destacadas de la vista pública `featured_deals` (Supabase REST, clave publishable).
 * Nunca lanza: sin configuración, con error, timeout, cancelación o respuesta vacía devuelve [].
 */
export async function fetchFeaturedDeals(country: string, signal?: AbortSignal, timeoutMs = DEALS_TIMEOUT_MS): Promise<Deal[]> {
  // Las EXPO_PUBLIC_* se sustituyen en el build solo si se referencian literalmente.
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key || !isCountryCode(country) || signal?.aborted) return [];

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const url = `${base}/rest/v1/featured_deals?select=*&country=eq.${encodeURIComponent(country)}&order=discount_pct.desc&limit=${DEALS_LIMIT}`;
    const res = await fetch(url, { signal: ctrl.signal, headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) return [];
    return parseDeals(await res.json(), DEALS_LIMIT);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
