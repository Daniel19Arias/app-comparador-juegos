export interface Trailer {
  name: string;
  poster: string | null;
  /** Vídeo reproducible (mp4 de 480p: ligero en móvil; si no hay, webm). */
  src: string;
  type: 'video/mp4' | 'video/webm';
}

const https = (u: unknown): string | null => (typeof u === 'string' && /^https?:\/\//.test(u) ? u.replace(/^http:\/\//, 'https://') : null);

/** Primer tráiler de un appdetails (`filters=movies`): { "<id>": { success, data: { movies: [{ name, thumbnail, mp4: {480,max}, webm }] } } }. null si no hay. */
export function parseTrailer(json: unknown, appid: string | number): Trailer | null {
  const entry = (json as Record<string, { success?: boolean; data?: { movies?: unknown } }> | null)?.[String(appid)];
  const movies = entry?.success ? entry.data?.movies : null;
  if (!Array.isArray(movies)) return null;
  for (const m of movies as { name?: unknown; thumbnail?: unknown; mp4?: Record<string, unknown>; webm?: Record<string, unknown> }[]) {
    const mp4 = https(m?.mp4?.['480'] ?? m?.mp4?.max);
    const webm = https(m?.webm?.['480'] ?? m?.webm?.max);
    const src = mp4 ?? webm;
    if (!src) continue;
    return {
      name: typeof m.name === 'string' && m.name.trim() ? m.name.trim() : 'Tráiler',
      poster: https(m.thumbnail),
      src,
      type: mp4 ? 'video/mp4' : 'video/webm',
    };
  }
  return null;
}
