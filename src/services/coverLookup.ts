import { storeFetchJson } from '../lib/http';
import { normalizeTitle } from './grouping';

const cache = new Map<string, Promise<string | null>>();
let running = 0;
const queue: Array<() => void> = [];

function slot(): Promise<void> {
  if (running < 3) { running++; return Promise.resolve(); }
  return new Promise((r) => queue.push(() => { running++; r(); }));
}
function release() { running--; queue.shift()?.(); }

/** Elige el resultado de Steam cuyo título coincide (igual o uno contenido en el otro); si ninguno, null. */
export function pickCover(json: unknown, title: string): string | null {
  const items = (json as { items?: unknown })?.items;
  if (!Array.isArray(items)) return null;
  const want = normalizeTitle(title);
  if (!want) return null;
  const rows: Array<{ id: unknown; got: string }> = [];
  for (const i of items) {
    const it = i as { id?: unknown; name?: unknown };
    if (typeof it?.name !== 'string' || (typeof it.id !== 'number' && typeof it.id !== 'string')) continue;
    rows.push({ id: it.id, got: normalizeTitle(it.name) });
  }
  // Primero coincidencia exacta; si no, una contenida en la otra (solo títulos de más de 4 letras).
  const hit =
    rows.find((r) => r.got === want) ??
    (want.length > 4 ? rows.find((r) => r.got.length > 4 && (r.got.includes(want) || want.includes(r.got))) : undefined);
  if (hit) return `https://cdn.cloudflare.steamstatic.com/steam/apps/${hit.id}/header.jpg`;
  return null;
}

/** Portada por título (Steam) para juegos sin imagen: Prime, favoritos importados, novedades manuales. Con caché y máx. 3 a la vez. */
export function findCover(title: string): Promise<string | null> {
  const key = normalizeTitle(title);
  const hit = cache.get(key);
  if (hit) return hit;
  const p = (async () => {
    await slot();
    try {
      const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(title)}&cc=ES&l=spanish`;
      return pickCover(await storeFetchJson('steam', url), title);
    } catch {
      return null;
    } finally {
      release();
    }
  })();
  cache.set(key, p);
  return p;
}
