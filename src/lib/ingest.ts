import { normalizeTitle } from '../services/grouping';
import type { Offer } from '../stores/types';

export interface GameRow {
  title: string;
  slug: string;
}

export interface OfferRow {
  game_id: string;
  store_id: string;
  store_game_id: string;
  country: string;
  currency: string;
  price: number | null;
  regular_price: number | null;
  discount_pct: number | null;
  url: string;
  image_url: string | null;
  last_seen_at: string;
}

export interface PriceSnapshot {
  price: number | null;
  regular_price: number | null;
}

/**
 * Valida data/tracked-games.json: { "_nota": "...", "games": ["título", ...] }.
 * Recorta espacios y quita vacíos y duplicados (sin distinguir mayúsculas).
 */
export function parseTrackedGames(json: unknown): string[] {
  const list = typeof json === 'object' && json !== null ? (json as { games?: unknown }).games : undefined;
  if (!Array.isArray(list)) throw new Error('tracked-games.json: falta el array "games"');
  const seen = new Set<string>();
  const out: string[] = [];
  for (const g of list) {
    if (typeof g !== 'string') throw new Error('tracked-games.json: todos los títulos deben ser texto');
    const t = g.trim();
    const k = t.toLowerCase();
    if (t && !seen.has(k)) {
      seen.add(k);
      out.push(t);
    }
  }
  return out;
}

/**
 * Une la lista fija con los títulos pedidos por usuarios (ya ordenados por interés). Sin duplicados
 * (insensible a mayúsculas y signos) y como mucho `maxRequested` títulos pedidos; la lista fija va primero.
 */
export function mergeTracked(fixed: string[], requested: string[], maxRequested: number): string[] {
  const seen = new Set(fixed.map((t) => normalizeTitle(t)));
  const out = [...fixed];
  let added = 0;
  for (const raw of requested) {
    const t = raw.trim();
    const k = normalizeTitle(t);
    if (!t || !k || seen.has(k)) continue;
    if (added >= maxRequested) break;
    seen.add(k);
    out.push(t);
    added++;
  }
  return out;
}

/** Slug estable a partir del título normalizado ("The Witcher® 3" -> "the-witcher-3"). */
export const slugify = (title: string): string => normalizeTitle(title).replace(/ /g, '-');

export const buildGameRow = (title: string): GameRow => ({ title, slug: slugify(title) });

/** Descuento en % entero; 0 si no hay rebaja; null si falta algún precio o el original no es válido. */
export function discountPct(price: number | null, regular: number | null | undefined): number | null {
  if (price == null || regular == null || !(regular > 0)) return null;
  return price >= regular ? 0 : Math.round((1 - price / regular) * 100);
}

export function buildOfferRow(offer: Offer, gameId: string, country: string, now: string): OfferRow {
  const regular = offer.regularPrice ?? null;
  return {
    game_id: gameId,
    store_id: offer.store,
    store_game_id: offer.storeGameId,
    country,
    currency: offer.currency,
    price: offer.price,
    regular_price: regular,
    discount_pct: discountPct(offer.price, regular),
    url: offer.url,
    image_url: offer.imageUrl ?? null,
    last_seen_at: now,
  };
}

export type GameKind = 'game' | 'extra';

/** Tipo que da la ficha de Steam (`appdetails`): juego u otra cosa (DLC, banda sonora, demo…); null si no lo dice. */
export function parseSteamKind(json: unknown, appId: string): GameKind | null {
  const entry = typeof json === 'object' && json !== null ? (json as Record<string, { data?: { type?: unknown } } | null>)[appId] : null;
  const type = entry?.data?.type;
  return typeof type === 'string' && type ? (type === 'game' ? 'game' : 'extra') : null;
}

/** Número de app de una oferta de Steam; null en las ediciones («sub:123», que son paquetes) y en las demás tiendas. */
export const steamAppId = (o: Pick<Offer, 'store' | 'storeGameId'>): string | null => (o.store === 'steam' && /^\d+$/.test(o.storeGameId) ? o.storeGameId : null);

/** Clave única de una oferta, igual que el unique (store_id, store_game_id, country). */
export const offerKey = (r: Pick<OfferRow, 'store_id' | 'store_game_id' | 'country'>): string =>
  `${r.store_id}|${r.store_game_id}|${r.country}`;

/** Solo se guarda un price_point si no había valor previo o cambió el precio o el precio original. */
export function shouldInsertPricePoint(last: PriceSnapshot | null | undefined, next: PriceSnapshot): boolean {
  if (!last) return true;
  const eq = (a: number | null | undefined, b: number | null | undefined) => (a ?? null) === (b ?? null);
  return !(eq(last.price, next.price) && eq(last.regular_price, next.regular_price));
}

/** Ejecuta fn con reintentos (espera creciente). Relanza el último error. `sleep` es inyectable para tests. */
export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: { attempts?: number; waitMs?: number; sleep?: (ms: number) => Promise<void>; shouldRetry?: (e: unknown) => boolean } = {},
): Promise<T> {
  const { attempts = 3, waitMs = 2000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), shouldRetry = () => true } = opts;
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= attempts || !shouldRetry(e)) throw e;
      await sleep(waitMs * i);
    }
  }
}

/** «2/4» -> { index: 2, total: 4 } (1-based); null si no es válido. */
export function parseShard(arg: string | undefined): { index: number; total: number } | null {
  const m = arg ? /^(\d+)\/(\d+)$/.exec(arg) : null;
  if (!m) return null;
  const index = Number(m[1]);
  const total = Number(m[2]);
  return total >= 1 && index >= 1 && index <= total ? { index, total } : null;
}

/** Reparte los títulos en `total` tramos estables (por posición) y devuelve el tramo `index`. */
export function selectShard<T>(items: T[], shard: { index: number; total: number } | null): T[] {
  if (!shard) return items;
  return items.filter((_, i) => i % shard.total === shard.index - 1);
}

/** Los `n` títulos más pedidos por usuarios primero y, si faltan, los de la lista fija; sin repetidos. */
export function topTitles(fixed: string[], requested: string[], n: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...requested, ...fixed]) {
    const t = raw.trim();
    const k = normalizeTitle(t);
    if (!t || !k || seen.has(k)) continue;
    seen.add(k);
    out.push(t);
    if (out.length >= n) break;
  }
  return out;
}

/** Ejecuta `fn` sobre todos los elementos con como máximo `concurrency` a la vez (los errores los gestiona `fn`). */
export async function runPool<T>(items: T[], concurrency: number, fn: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++];
      await fn(item);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, items.length)) }, worker));
}
