import { storeFetchJson } from '../lib/http';
import { dealGameKey } from '../features/dealVariants';
import { steamCover } from '../features/topSellers';
import { normalizeTitle } from './grouping';

const cache = new Map<string, Promise<string | null>>();
let running = 0;
const queue: Array<() => void> = [];

function slot(): Promise<void> {
  if (running < 3) { running++; return Promise.resolve(); }
  return new Promise((r) => queue.push(() => { running++; r(); }));
}
function release() { running--; queue.shift()?.(); }

export interface CoverApp {
  id: number;
  /** La portada cuelga de una ruta con hash (juegos nuevos): hay que preguntar cuál es. */
  hashed: boolean;
}

/**
 * Juego de Steam cuya portada sirve para `title`: el del mismo nombre o, si no, el mismo juego en otra edición (`dealGameKey`).
 * Nunca uno «que contiene» el título: «Grand Theft Auto VI» sacaba la portada de «Grand Theft Auto: Vice City» y «Fable», la de
 * «Fable Anniversary». Si no hay ninguno, null (portada tipográfica).
 */
export function pickCoverApp(json: unknown, title: string): CoverApp | null {
  const items = (json as { items?: unknown })?.items;
  if (!Array.isArray(items)) return null;
  const want = normalizeTitle(title);
  const game = dealGameKey(title);
  if (!want || !game) return null;
  const rows: Array<CoverApp & { name: string }> = [];
  for (const i of items) {
    const it = i as { id?: unknown; name?: unknown; type?: unknown; tiny_image?: unknown };
    const id = Number(it?.id);
    // Los paquetes (`sub`, `bundle`) llevan otro id: su imagen no está en /apps/.
    if (typeof it?.name !== 'string' || !Number.isInteger(id) || id <= 0 || (it.type !== undefined && it.type !== 'app')) continue;
    rows.push({ id, name: it.name, hashed: typeof it.tiny_image === 'string' && /\/apps\/\d+\/[0-9a-f]{40}\//.test(it.tiny_image) });
  }
  const hit = rows.find((r) => normalizeTitle(r.name) === want) ?? rows.find((r) => dealGameKey(r.name) === game);
  return hit ? { id: hit.id, hashed: hit.hashed } : null;
}

/** Portada por título (Steam) para juegos sin imagen: Prime, favoritos importados, novedades manuales. Con caché y máx. 3 a la vez. */
export function findCover(title: string): Promise<string | null> {
  const key = normalizeTitle(title);
  const hit = cache.get(key);
  if (hit) return hit;
  const p = (async () => {
    await slot();
    try {
      // Sin signos: Steam entiende « - » como «excluye esta palabra» («FINAL FANTASY TACTICS - The Ivalice Chronicles» no daba nada).
      const search = async (term: string) => pickCoverApp(await storeFetchJson('steam', `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&cc=ES&l=spanish`), title);
      const game = dealGameKey(title);
      // Una edición («Mortal Kombat 11 Ultimate») puede no existir como juego: se prueba también con el nombre del juego.
      const app = (await search(key)) ?? (game && game !== key ? await search(game) : null);
      if (!app) return null;
      if (!app.hashed) return steamCover(app.id, null);
      const details = (await storeFetchJson('steam', `https://store.steampowered.com/api/appdetails?appids=${app.id}&filters=basic&cc=ES&l=spanish`)) as Record<string, { data?: { header_image?: unknown } } | undefined> | null;
      return steamCover(app.id, details?.[String(app.id)]?.data?.header_image);
    } catch {
      return null;
    } finally {
      release();
    }
  })();
  cache.set(key, p);
  return p;
}
