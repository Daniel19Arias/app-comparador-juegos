import { isCountryCode } from '../features/country';
import { dealGameKey, gameKeyer } from '../features/dealVariants';
import { parseDeals, type Deal } from '../features/deals';

export const DEALS_TIMEOUT_MS = 6000;
const DEALS_LIMIT = 24;
/** Tope al pedir las ofertas de un solo juego: sobra para todas sus versiones aunque haya otros con el mismo comienzo. */
const GAME_DEALS_LIMIT = 60;

/** Una lectura de la vista pública `featured_deals` (Supabase REST, clave publishable). Nunca lanza. */
async function readDeals(country: string, filter: string, limit: number, signal: AbortSignal | undefined, timeoutMs: number): Promise<{ deals: Deal[]; failed: boolean }> {
  // Las EXPO_PUBLIC_* se sustituyen en el build solo si se referencian literalmente.
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key || !isCountryCode(country) || signal?.aborted) return { deals: [], failed: false };

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const url = `${base}/rest/v1/featured_deals?select=*&country=eq.${encodeURIComponent(country)}${filter}&order=discount_pct.desc&limit=${limit}`;
    const res = await fetch(url, { signal: ctrl.signal, headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) return { deals: [], failed: true };
    return { deals: parseDeals(await res.json(), limit), failed: false };
  } catch {
    // Cancelada por quien llama = no es un fallo; timeout o sin red = fallo.
    return { deals: [], failed: !signal?.aborted };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

/**
 * Ofertas destacadas. Nunca lanza: sin configuración, con error, timeout, cancelación o respuesta vacía devuelve [].
 */
export async function fetchFeaturedDealsResult(country: string, signal?: AbortSignal, timeoutMs = DEALS_TIMEOUT_MS, store?: string): Promise<{ deals: Deal[]; failed: boolean }> {
  return readDeals(country, store ? `&store=eq.${encodeURIComponent(store)}` : '', DEALS_LIMIT, signal, timeoutMs);
}

/** Todas las versiones en oferta de un juego (plataformas y ediciones, en cualquier tienda), de más barata a más cara. */
export async function fetchGameDeals(title: string, country: string, signal?: AbortSignal, timeoutMs = DEALS_TIMEOUT_MS): Promise<Deal[]> {
  // Se piden los títulos que empiezan por las mismas palabras (con sus acentos) y aquí se decide cuáles son el juego.
  const count = dealGameKey(title).split(' ').filter(Boolean).length;
  const words = title.split(/[^0-9A-Za-z\u00C0-\u024F]+/).filter(Boolean).slice(0, count);
  if (words.length === 0) return [];
  const { deals } = await readDeals(country, `&game_title=ilike.${words.map(encodeURIComponent).join('*')}*`, GAME_DEALS_LIMIT, signal, timeoutMs);
  const keyOf = gameKeyer([title, ...deals.map((d) => d.title)]);
  return deals.filter((d) => keyOf(d.title) === keyOf(title)).sort((a, b) => a.price - b.price);
}

/** Igual que `fetchFeaturedDealsResult` pero solo las ofertas (nunca lanza). */
export async function fetchFeaturedDeals(country: string, signal?: AbortSignal, timeoutMs = DEALS_TIMEOUT_MS): Promise<Deal[]> {
  return (await fetchFeaturedDealsResult(country, signal, timeoutMs)).deals;
}
