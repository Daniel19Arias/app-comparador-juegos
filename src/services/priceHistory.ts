import { isCountryCode } from '../features/country';
import { historicLowKeys, parseHistory, type HistoryPoint } from '../features/priceHistory';
import type { GameResult } from './grouping';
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


const LOWS_MAX_GAMES = 24;

/**
 * Juegos de una búsqueda que están en su mínimo histórico, con UNA sola petición a `price_history`.
 * Nunca lanza: si falla, devuelve un conjunto vacío (simplemente no se muestra la insignia).
 */
export async function fetchHistoricLows(games: GameResult[], country: string, signal?: AbortSignal, timeoutMs = HISTORY_TIMEOUT_MS): Promise<Set<string>> {
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const list = games.filter((g) => g.best?.price != null && normalizeTitle(g.title)).slice(0, LOWS_MAX_GAMES);
  if (!base || !key || list.length === 0 || !isCountryCode(country) || signal?.aborted) return new Set();

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const filters = list.map((g) => `game_title.ilike.*${normalizeTitle(g.title).split(' ').join('*')}*`).join(',');
    const url =
      `${base}/rest/v1/price_history?select=game_title,store,currency,price,valid_from` +
      `&country=eq.${encodeURIComponent(country)}&or=(${encodeURIComponent(filters)})` +
      `&order=valid_from.asc&limit=${HISTORY_LIMIT}`;
    const res = await fetch(url, { signal: ctrl.signal, headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) return new Set();
    const points = parseHistory(await res.json());
    return historicLowKeys(
      list.map((g) => ({ key: g.key, price: g.best?.price ?? null, currency: g.best?.currency ?? '' })),
      points,
      normalizeTitle,
    );
  } catch {
    return new Set();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
