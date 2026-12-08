export interface Trailer {
  name: string;
  poster: string | null;
  /** Lista HLS (.m3u8) del tráiler; mp4/webm solo si Steam aún los da (formato antiguo). */
  src: string;
  kind: 'hls' | 'mp4' | 'webm';
}

const https = (u: unknown): string | null => (typeof u === 'string' && /^https?:\/\//.test(u) ? u.replace(/^http:\/\//, 'https://') : null);

type Movie = { name?: unknown; thumbnail?: unknown; hls_h264?: unknown; mp4?: Record<string, unknown>; webm?: Record<string, unknown> };

/**
 * Primer tráiler de un appdetails (`filters=movies`): { "<id>": { success, data: { movies: [...] } } }.
 * Steam hoy da `hls_h264` (+ dash); el `mp4`/`webm` antiguo se acepta si aparece. null si no hay ninguno.
 */
export function parseTrailer(json: unknown, appid: string | number): Trailer | null {
  const entry = (json as Record<string, { success?: boolean; data?: { movies?: unknown } }> | null)?.[String(appid)];
  const movies = entry?.success ? entry.data?.movies : null;
  if (!Array.isArray(movies)) return null;
  for (const m of movies as Movie[]) {
    const hls = https(m?.hls_h264);
    const mp4 = https(m?.mp4?.['480'] ?? m?.mp4?.max);
    const webm = https(m?.webm?.['480'] ?? m?.webm?.max);
    const found: { src: string; kind: Trailer['kind'] } | null = hls ? { src: hls, kind: 'hls' } : mp4 ? { src: mp4, kind: 'mp4' } : webm ? { src: webm, kind: 'webm' } : null;
    if (!found) continue;
    return { name: typeof m.name === 'string' && m.name.trim() ? m.name.trim() : 'Tráiler', poster: https(m.thumbnail), ...found };
  }
  return null;
}
