import { getAppearance } from '../features/appearance';
import { adapters } from '../stores';
import { StoreError, STORE_ERROR_MESSAGES } from '../stores/errors';
import type { Offer, StoreAdapter, StoreId } from '../stores/types';
import { combineSignals, createAbortError } from '../lib/abort';
import { cacheKey, LruCache } from './cache';
import { baseVariantKey, closestTitle, dropUnrelated, groupOffers, isAddOn, isExtra, MATCH_ALL, matchRank, matchWords, normalizeTitle, splitEdition, type GameResult } from './grouping';
import { correctQuery, expandNickname } from './searchQuery';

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
  /** Lo que se ha buscado de verdad, si no es lo escrito: un apodo («bg3») o una errata («sequiro»). */
  searched?: string;
}

const RETRY_WAIT_MS = 300;
/** Fallos que suelen arreglarse solos: sin conexión un instante o error del servidor (5xx). */
const isPassing = (e: unknown): boolean => e instanceof StoreError && (e.kind === 'network' || (e.kind === 'http' && /HTTP 5\d\d/.test(e.message)));

/** Consulta una tienda; un fallo pasajero se reintenta una vez (dentro del mismo límite de tiempo). */
async function searchOnceMore(a: StoreAdapter, query: string, country: string, signal: AbortSignal): Promise<Offer[]> {
  try {
    return await a.search(query, country, signal);
  } catch (e) {
    if (signal.aborted || !isPassing(e)) throw e;
    await new Promise((r) => setTimeout(r, RETRY_WAIT_MS));
    if (signal.aborted) throw e;
    return a.search(query, country, signal);
  }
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
    searchOnceMore(a, query, country, signal).then(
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

  const ask = (list: StoreAdapter[], text: string, onOffers?: (offers: Offer[]) => void) => Promise.allSettled(
    list.map((a) => searchWithTimeout(a, text, country, signal, timeoutMs).then((offers) => { onOffers?.(offers); return offers; })),
  );
  const offersOf = (settled: PromiseSettledResult<Offer[]>[]) => settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  /** ¿Algún juego (no un complemento) tiene todo lo escrito? */
  const found = (offers: Offer[], text: string) => offers.some((o) => !isExtra(o.gameTitle) && !isAddOn(o.gameTitle) && matchRank(o.gameTitle, text) <= MATCH_ALL);
  const group = (offers: Offer[], text: string) => dropUnrelated(groupOffers(offers, text, GROUPING), text);

  const nickname = expandNickname(query);
  let wanted = nickname ?? query;
  // Resultados progresivos: cada tienda que responde con juegos dispara onPartial (sin fallos: esos solo salen al final).
  // Mientras nada encaje con lo escrito no se enseña: puede ser una errata que se corrige enseguida.
  const early: Offer[] = [];
  const showEarly = (offers: Offer[]) => {
    if (!onPartial || signal?.aborted || offers.length === 0) return;
    early.push(...offers);
    if (found(early, wanted)) onPartial({ games: group(early, wanted), failed: [], ...(wanted !== query && { searched: wanted }) });
  };
  const settled = await ask(storeAdapters, wanted, showEarly);
  if (signal?.aborted) throw createAbortError();

  const failed: StoreFailure[] = [];
  settled.forEach((r, i) => {
    if (r.status === 'rejected') failed.push({ store: storeAdapters[i].id, name: storeAdapters[i].name, reason: reasonOf(r.reason) });
  });
  const answered = storeAdapters.filter((_, i) => settled[i].status === 'fulfilled');
  let all = offersOf(settled);

  // Nada encaja: si parece una errata de un juego conocido, se busca bien escrito.
  if (!nickname && !found(all, query)) {
    const fixed = correctQuery(query);
    if (fixed) {
      wanted = fixed;
      early.length = 0;
      const better = offersOf(await ask(answered, fixed, showEarly));
      if (signal?.aborted) throw createAbortError();
      if (found(better, fixed)) all = better;
      else wanted = query;
    }
  }

  // Segunda vuelta: el juego que mejor encaja puede faltar en alguna tienda que sí respondió porque no entiende lo escrito
  // («dark souls 3» en Xbox, «read dead redemption 2» en Steam). Se repite ahí con el título tal como lo escribe otra tienda.
  const top = groupOffers(all, wanted, GROUPING)[0];
  const exact = !!top && !isExtra(top.title) && !isAddOn(top.title) && matchRank(top.key, wanted) < MATCH_ALL;
  const similar = exact ? top.title : closestTitle(all, wanted);
  const canonical = similar ?? top?.title; // sin parecido solo se completa a las tiendas vacías
  // Si lo buscado ya lleva la edición (un favorito: «… - GOTY Edition»), a quien no lo encuentra se le pregunta sin ella.
  const hasEdition = splitEdition(baseVariantKey(wanted)).edition !== 'standard';
  const again = canonical && (hasEdition ? splitEdition(baseVariantKey(canonical)).base : canonical);
  if (canonical && again && normalizeTitle(again) !== normalizeTitle(wanted)) {
    const baseOf = (title: string) => matchWords(splitEdition(baseVariantKey(title)).base).join(' ');
    const base = baseOf(canonical);
    const missing = answered.filter((a) => (similar ? !all.some((o) => o.store === a.id && baseOf(o.gameTitle) === base) : !all.some((o) => o.store === a.id)));
    if (missing.length > 0) {
      all = [...all, ...offersOf(await ask(missing, again))];
      if (signal?.aborted) throw createAbortError();
    }
  }

  // Con una errata ningún título coincide con lo escrito y todo empata: se ordena respecto al título corregido.
  const rankBy = !exact && similar && normalizeTitle(similar) !== normalizeTitle(wanted) ? similar : wanted;
  const result: CompareResult = { games: group(all, rankBy), failed, ...(wanted !== query && { searched: wanted }) };
  if (failed.length === 0) compareCache.set(key, result); // no se cachean errores
  return result;
}
