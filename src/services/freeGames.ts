import { freeGamesPath } from '../features/earlyData';
import { parseFreeGames, type FreeGame } from '../features/freeGames';
import { takeEarly } from '../lib/early';

export const FREE_GAMES_TIMEOUT_MS = 6000;
export const FREE_GAMES_LIMIT = 8;

/**
 * Juegos gratis vigentes de la vista pública `current_free_games` (Supabase REST, clave publishable).
 * No dependen del país. Nunca lanza: sin configuración, con error, timeout o cancelación devuelve [].
 */
export async function fetchFreeGames(signal?: AbortSignal, timeoutMs = FREE_GAMES_TIMEOUT_MS, now: number = Date.now()): Promise<FreeGame[]> {
  return (await fetchFreeGamesResult(signal, timeoutMs, now)).games;
}

/** Como `fetchFreeGames` pero distingue «no hay ninguno» (confirmado) de «no se ha podido comprobar». */
export async function fetchFreeGamesResult(signal?: AbortSignal, timeoutMs = FREE_GAMES_TIMEOUT_MS, now: number = Date.now()): Promise<{ games: FreeGame[]; failed: boolean }> {
  const fail = { games: [] as FreeGame[], failed: true };
  // Las EXPO_PUBLIC_* se sustituyen en el build solo si se referencian literalmente.
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key || signal?.aborted) return fail;

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const url = `${base}${freeGamesPath(FREE_GAMES_LIMIT)}`;
    // Ya pedido en la cabecera de la página: se aprovecha; si aquello falló, se pide aquí.
    const early = takeEarly(url);
    if (early) {
      const aborted = new Promise<null>((resolve) => ctrl.signal.addEventListener('abort', () => resolve(null), { once: true }));
      const rows = await Promise.race([early, aborted]);
      if (Array.isArray(rows)) return { games: parseFreeGames(rows, now, FREE_GAMES_LIMIT), failed: false };
    }
    const res = await fetch(url, { signal: ctrl.signal, headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) return fail;
    const body = await res.json();
    if (!Array.isArray(body)) return fail;
    return { games: parseFreeGames(body, now, FREE_GAMES_LIMIT), failed: false };
  } catch {
    return fail;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
