import { getAppearance } from '../features/appearance';
import { adapters } from '../stores';
import { StoreError, STORE_ERROR_MESSAGES } from '../stores/errors';
import type { Offer, StoreAdapter, StoreId } from '../stores/types';
import { combineSignals, createAbortError } from '../lib/abort';
import { cacheKey, LruCache } from './cache';
import { baseVariantKey, closestTitle, groupOffers, normalizeTitle, splitEdition, type GameResult } from './grouping';

export { normalizeTitle, type GameResult } from './grouping';

const STORE_TIMEOUT_MS = 8000;
/** En la búsqueda y la ficha, las versiones de plataforma son el mismo juego. */
const GROUPING = { joinVariants: true } as const;

const compareCache = new LruCache<CompareResult>();

/** Vacía la caché en memoria (tests). */
export function clearCompareCache(): void {
  compareCache.clear();
}

export interface StoreFailure {
  store: StoreId;
  name: string;
  reason: string;
}

export interface CompareResult {
  games: GameResult[];
  failed: StoreFailure[];
}

/** Ejecuta la búsqueda de una tienda con timeout; al vencer aborta también el fetch. */
function searchWithTimeout(a: StoreAdapter, query: string, country: string, parent: AbortSignal | undefined, ms: number): Promise<Offer[]> {
  const timeout = new AbortController();
  const { signal, cleanup } = combineSignals(parent, timeout.signal);
  return new Promise<Offer[]>((resolve, reject) => {
    const t = setTimeout(() => {
      timeout.abort();
      reject(new StoreError('timeout', a.id));
    }, ms);
    const onAbort = () => reject(createAbortError());
    parent?.addEventListener('abort', onAbort, { once: true });
    const done = () => { clearTimeout(t); parent?.removeEventListener('abort', onAbort); cleanup(); };
    a.search(query, country, signal).then(
      (v) => { done(); resolve(v); },
      (e) => { done(); reject(e); },
    );
  });
}

function reasonOf(e: unknown): string {
  if (e instanceof StoreError) return STORE_ERROR_MESSAGES[e.kind];
  return e instanceof Error ? e.message : String(e);
}

/** Tiendas que el usuario no ha ocultado en Ajustes. */
function activeAdapters(): StoreAdapter[] {
  const hidden = getAppearance().hiddenStores;
  const list = adapters.filter((a) => !hidden.includes(a.id));
  return list.length > 0 ? list : adapters;
}

/** Consulta todas las tiendas en paralelo; una tienda caída no rompe el resto. Rechaza con AbortError si se cancela. */
export async function compareGame(
  query: string,
  country = 'ES',
  signal?: AbortSignal,
  storeAdapters: StoreAdapter[] = activeAdapters(),
  timeoutMs = STORE_TIMEOUT_MS,
  onPartial?: (partial: CompareResult) => void,
): Promise<CompareResult> {
  if (signal?.aborted) throw createAbortError();
  const key = cacheKey(query, country) + (storeAdapters.length === adapters.length ? '' : `|${storeAdapters.map((a) => a.id).join(',')}`);
  const cached = compareCache.get(key);
  if (cached) return cached;

  // Resultados progresivos: cada tienda que responde con juegos dispara onPartial (sin fallos: esos solo salen al final).
  const early: Offer[] = [];
  const settled = await Promise.allSettled(
    storeAdapters.map((a) =>
      searchWithTimeout(a, query, country, signal, timeoutMs).then((offers) => {
        if (onPartial && !signal?.aborted && offers.length > 0) {
          early.push(...offers);
          onPartial({ games: groupOffers([...early], query, GROUPING), failed: [] });
        }
        return offers;
      }),
    ),
  );
  if (signal?.aborted) throw createAbortError();

  const failed: StoreFailure[] = [];
  const all: Offer[] = [];
  settled.forEach((r, i) => {
    if (r.status === 'rejected') {
      failed.push({ store: storeAdapters[i].id, name: storeAdapters[i].name, reason: reasonOf(r.reason) });
      return;
    }
    all.push(...r.value);
  });

  // Segunda vuelta: si el título que mejor encaja con lo escrito (p. ej. «read dead redemption 2» -> «Red Dead Redemption 2»,
  // que solo PlayStation entiende) no está en alguna tienda que sí respondió, se repite su búsqueda con ese título.
  const similar = closestTitle(all, query);
  const canonical = similar ?? groupOffers(all, query, GROUPING)[0]?.title; // sin parecido (p. ej. «rdr2») solo se completa a las tiendas vacías
  if (canonical && normalizeTitle(canonical) !== normalizeTitle(query)) {
    const base = splitEdition(baseVariantKey(canonical)).base;
    const has = (store: StoreId) => all.some((o) => o.store === store && splitEdition(baseVariantKey(o.gameTitle)).base === base);
    const missing = settled
      .map((r, i) => (r.status === 'fulfilled' && (similar ? !has(storeAdapters[i].id) : r.value.length === 0) ? storeAdapters[i] : null))
      .filter((a): a is StoreAdapter => a !== null);
    if (missing.length > 0) {
      const again = await Promise.allSettled(missing.map((a) => searchWithTimeout(a, canonical, country, signal, timeoutMs)));
      if (signal?.aborted) throw createAbortError();
      again.forEach((r) => { if (r.status === 'fulfilled') all.push(...r.value); });
    }
  }

  // Con una errata ningún título coincide con lo escrito y todo empata en relevancia (ganaría el más barato, aunque no
  // tenga relación): se ordena respecto al título corregido.
  const rankBy = similar && normalizeTitle(similar) !== normalizeTitle(query) ? similar : query;
  const result: CompareResult = { games: groupOffers(all, rankBy, GROUPING), failed };
  if (failed.length === 0) compareCache.set(key, result); // no se cachean errores
  return result;
}
