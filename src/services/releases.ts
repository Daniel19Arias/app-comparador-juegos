import { parseReleases, type Release } from '../features/releases';

export const RELEASES_TIMEOUT_MS = 6000;

/**
 * Novedades de la vista pública `current_releases` (Supabase REST, clave publishable).
 * Nunca lanza: sin configuración, con error, timeout o cancelación devuelve [].
 */
export async function fetchReleases(signal?: AbortSignal, timeoutMs = RELEASES_TIMEOUT_MS): Promise<Release[]> {
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key || signal?.aborted) return [];

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}/rest/v1/current_releases?select=*&limit=200`, {
      signal: ctrl.signal,
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) return [];
    return parseReleases(await res.json());
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
