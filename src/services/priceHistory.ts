import { isCountryCode } from '../features/country';
import { parseHistory, type HistoryPoint } from '../features/priceHistory';
import { normalizeTitle } from './grouping';

export const HISTORY_TIMEOUT_MS = 6000;
const HISTORY_LIMIT = 1000;

/**
 * Historial de precios de un juego (vista pública `price_history`). Los títulos varían entre tiendas,
 * así que se pide por título aproximado y se filtra por título normalizado igual. Nunca lanza: devuelve [].
 */
export async function fetchPriceHistory(title: string, country: string, signal?: AbortSignal, timeoutMs = HISTORY_TIMEOUT_MS): Promise<HistoryPoint[]> {
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const wanted = normalizeTitle(title);
  if (!base || !key || !wanted || !isCountryCode(country) || signal?.aborted) return [];

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    // Solo palabras alfanuméricas: sin comodines ni caracteres con significado en PostgREST.
    const pattern = `*${wanted.split(' ').join('*')}*`;
    const url =
      `${base}/rest/v1/price_history?select=game_title,store,currency,price,valid_from` +
      `&country=eq.${encodeURIComponent(country)}&game_title=ilike.${encodeURIComponent(pattern)}` +
      `&order=valid_from.asc&limit=${HISTORY_LIMIT}`;
    const res = await fetch(url, { signal: ctrl.signal, headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) return [];
    const body: unknown = await res.json();
    const rows = Array.isArray(body) ? body.filter((r) => r && typeof r.game_title === 'string' && normalizeTitle(r.game_title) === wanted) : [];
    return parseHistory(rows);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
