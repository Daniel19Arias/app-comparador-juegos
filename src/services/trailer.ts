import { storeFetchJson } from '../lib/http';
import { parseTrailer, type Trailer } from '../features/trailer';

/** Tráiler de un juego de Steam por su appid; null si no hay o falla (la sección simplemente no se muestra). */
export async function fetchTrailer(appid: string, signal?: AbortSignal): Promise<Trailer | null> {
  if (!/^\d+$/.test(appid)) return null;
  try {
    const json = await storeFetchJson('steam', `https://store.steampowered.com/api/appdetails?appids=${appid}&filters=movies&l=spanish`, { signal });
    return parseTrailer(json, appid);
  } catch {
    return null;
  }
}
