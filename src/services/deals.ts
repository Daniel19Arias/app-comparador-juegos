import { isCountryCode } from '../features/country';
import { dealGameKey, gameKeyer } from '../features/dealVariants';
import { parseDeals, type Deal } from '../features/deals';

export const DEALS_TIMEOUT_MS = 6000;
const DEALS_LIMIT = 24;
/** Tope al pedir las ofertas de un solo juego: sobra para todas sus versiones aunque haya otros con el mismo comienzo. */
const GAME_DEALS_LIMIT = 60;

/** Solo las columnas que se usan: la mitad de peso que `*`. */
const COLUMNS = 'game_title,store,price,regular_price,discount_pct,currency,url,image_url,last_seen_at,kind';

/** Una lectura de la vista pública `featured_deals` (Supabase REST, clave publishable). Nunca lanza. */
async function readDeals(country: string, filter: string, limit: number, signal: AbortSignal | undefined, timeoutMs: number, order = 'discount_pct.desc'): Promise<{ deals: Deal[]; failed: boolean; rows?: number }> {
  // Las EXPO_PUBLIC_* se sustituyen en el build solo si se referencian literalmente.
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key || !isCountryCode(country) || signal?.aborted) return { deals: [], failed: false };

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const url = `${base}/rest/v1/featured_deals?select=${COLUMNS}&country=eq.${encodeURIComponent(country)}${filter}&order=${order}&limit=${limit}`;
    const res = await fetch(url, { signal: ctrl.signal, headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) return { deals: [], failed: true };
    const body: unknown = await res.json();
    return { deals: parseDeals(body, limit), failed: false, rows: Array.isArray(body) ? body.length : 0 };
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

/** Filas por respuesta (el tope de la API). */
const PAGE = 1000;
const MAX_PAGES = 6;

/**
 * TODAS las ofertas vigentes de un país, para filtrar y ordenar en el navegador (`/ofertas`, `/tienda/<id>`, `/rebajas`). Pide las
 * dos primeras páginas a la vez (hoy caben ahí) y sigue mientras vengan llenas. Falla solo si no llega la primera. Nunca lanza.
 */
export async function fetchAllDeals(country: string, signal?: AbortSignal, timeoutMs = 12_000): Promise<{ deals: Deal[]; failed: boolean }> {
  const page = (n: number) => readDeals(country, `&offset=${n * PAGE}`, PAGE, signal, timeoutMs, 'discount_pct.desc,game_title.asc,store.asc');
  const pages = await Promise.all([page(0), page(1)]);
  if (pages[0].failed) return { deals: [], failed: true };
  while (pages.length < MAX_PAGES && pages[pages.length - 1].rows === PAGE) pages.push(await page(pages.length));
  // La misma fila puede venir en dos páginas si la base cambia entre una y otra.
  const seen = new Set<string>();
  const deals = pages.flatMap((p) => p.deals).filter((d) => {
    const id = `${d.key}|${d.url}`;
    return seen.has(id) ? false : (seen.add(id), true);
  });
  return { deals, failed: false };
}

/** Descuento mínimo de las ofertas de la portada. */
export const TOP_MIN_PCT = 50;

/** Candidatas a la portada: las más caras de fábrica entre las que bajan `TOP_MIN_PCT` % o más (una petición pequeña). Nunca lanza. */
export async function fetchTopDeals(country: string, signal?: AbortSignal, timeoutMs = DEALS_TIMEOUT_MS): Promise<{ deals: Deal[]; failed: boolean }> {
  return readDeals(country, `&discount_pct=gte.${TOP_MIN_PCT}`, 160, signal, timeoutMs, 'regular_price.desc.nullslast');
}
