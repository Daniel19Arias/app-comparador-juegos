import { isCountryCode } from '../features/country';
import { historicLowKeys, LOW_MIN_DAYS, parseHistory, type HistoryPoint } from '../features/priceHistory';
import type { GameResult } from './grouping';
import { baseVariantKey, displayTitle, normalizeTitle } from './grouping';

export const HISTORY_TIMEOUT_MS = 6000;
const HISTORY_LIMIT = 1000;

export interface HistoryResult { points: HistoryPoint[]; /** No se ha podido leer (distinto de «no hay historial»). */ failed: boolean }

/**
 * Historial de precios de un juego (vista pública `price_history`). Los títulos varían entre tiendas («Ultimate Edition» en Xbox y
 * Steam, «Edición Definitiva» en PlayStation), así que se acepta una lista: una petición por título distinto (máx. 4; las versiones
 * de plataforma van en la misma) y se unen. Nunca lanza.
 */
export async function fetchPriceHistoryResult(titles: string | string[], country: string, signal?: AbortSignal, timeoutMs = HISTORY_TIMEOUT_MS): Promise<HistoryResult> {
  const byBase = new Map<string, string>();
  for (const raw of Array.isArray(titles) ? titles : [titles]) {
    const n = baseVariantKey(raw);
    if (n && !byBase.has(n)) byBase.set(n, displayTitle(raw));
  }
  const parts = await Promise.all([...byBase].slice(0, 4).map(([wanted, raw]) => fetchHistoryFor(wanted, raw, country, signal, timeoutMs)));
  const points = parts.flatMap((p) => p ?? []).sort((a, b) => a.at - b.at);
  return { points, failed: points.length === 0 && parts.includes(null) };
}

/** Lo mismo, sin distinguir fallo de vacío: devuelve []. */
export async function fetchPriceHistory(titles: string | string[], country: string, signal?: AbortSignal, timeoutMs = HISTORY_TIMEOUT_MS): Promise<HistoryPoint[]> {
  return (await fetchPriceHistoryResult(titles, country, signal, timeoutMs)).points;
}

/** Palabras del título para un patrón ilike: solo ASCII alfanumérico; cada palabra se corta en la primera letra con tilde. */
export function likeWords(title: string): string[] {
  return title.split(/[^\p{L}\p{N}]+/u).map((w) => (w.match(/^[A-Za-z0-9]*/)?.[0] ?? '').toLowerCase()).filter(Boolean);
}

/** null si la petición falla. */
async function fetchHistoryFor(wanted: string, raw: string, country: string, signal: AbortSignal | undefined, timeoutMs: number): Promise<HistoryPoint[] | null> {
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key || !wanted || !isCountryCode(country) || signal?.aborted) return [];

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    // Solo palabras alfanuméricas: sin comodines ni caracteres con significado en PostgREST.
    // Las palabras con tilde se cortan en la primera letra no ASCII («Edición» -> «edici»): ilike no ignora acentos.
    const pattern = `*${likeWords(raw).join('*')}*`;
    const url =
      `${base}/rest/v1/price_history?select=game_title,store,currency,price,valid_from` +
      `&country=eq.${encodeURIComponent(country)}&game_title=ilike.${encodeURIComponent(pattern)}` +
      `&order=valid_from.asc&limit=${HISTORY_LIMIT}`;
    const res = await fetch(url, { signal: ctrl.signal, headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) return null;
    const body: unknown = await res.json();
    const rows = Array.isArray(body) ? body.filter((r) => r && typeof r.game_title === 'string' && baseVariantKey(r.game_title) === wanted) : [];
    return parseHistory(rows);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}


const LOWS_MAX_GAMES = 24;

/**
 * Juegos de una búsqueda que están en su mínimo registrado (con al menos `minDays` días de seguimiento), con UNA sola petición a
 * `price_history`. Nunca lanza: si falla, devuelve un conjunto vacío (simplemente no se muestra la insignia).
 */
export async function fetchHistoricLows(games: GameResult[], country: string, signal?: AbortSignal, timeoutMs = HISTORY_TIMEOUT_MS, minDays = LOW_MIN_DAYS): Promise<Set<string>> {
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
      baseVariantKey,
      minDays,
    );
  } catch {
    return new Set();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
