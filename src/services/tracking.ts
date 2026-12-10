export type TrackingResult = 'ok' | 'full' | 'rate' | 'invalid' | 'error';

export const TRACKING_TIMEOUT_MS = 6000;

/**
 * Pide que se siga el precio de un juego (función `request_tracking` de Supabase, clave publishable).
 * Nunca lanza: sin configuración, con error o timeout devuelve 'error'.
 */
export async function requestTracking(title: string, signal?: AbortSignal, timeoutMs = TRACKING_TIMEOUT_MS): Promise<TrackingResult> {
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key || signal?.aborted) return 'error';

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}/rest/v1/rpc/request_tracking`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_title: title }),
    });
    if (!res.ok) return 'error';
    const body: unknown = await res.json();
    return body === 'ok' || body === 'full' || body === 'rate' || body === 'invalid' ? body : 'error';
  } catch {
    return 'error';
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export const MAX_TRACK_BATCH = 20;

/** Pide seguimiento de varios títulos en serie (tope MAX_TRACK_BATCH); para al llenarse. Devuelve las claves aceptadas y si se llenó. */
export async function requestTrackingMany(
  items: { key: string; title: string }[],
  send: (title: string) => Promise<TrackingResult> = requestTracking,
): Promise<{ done: string[]; full: boolean }> {
  const done: string[] = [];
  for (const it of items.slice(0, MAX_TRACK_BATCH)) {
    const r = await send(it.title);
    if (r === 'ok') done.push(it.key);
    else if (r === 'full' || r === 'rate') return { done, full: true };
  }
  return { done, full: false };
}
