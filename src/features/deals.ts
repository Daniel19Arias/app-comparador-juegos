import type { StoreId } from '../stores/types';
import { NINTENDO_MAX_DISCOUNT_PCT, NINTENDO_TRUSTED_SINCE } from '../stores/nintendoGuard';
import { STORE_NAMES } from '../theme/stores';
import { dealFichaKey, gameKeyer } from './dealVariants';

/** Oferta destacada ya validada (vista pública `featured_deals`). */
export interface Deal {
  key: string;
  title: string;
  store: StoreId;
  price: number;
  regularPrice: number | null;
  discountPct: number;
  currency: string;
  url: string;
  imageUrl?: string;
  /** Última vez que la ingesta vio esta oferta (`last_seen_at`, ms epoch); null si la fila no lo trae. */
  seenAt?: number | null;
  /** Steam lo clasifica como DLC, banda sonora, demo… (`games.kind`). */
  extra?: boolean;
  /** Otras tiendas con el mismo juego en oferta (solo tras `groupDeals`). */
  alsoIn?: StoreId[];
  /** Hay más de una edición en oferta (solo tras `groupDeals`). */
  versions?: boolean;
}

export const isStoreId = (v: unknown): v is StoreId => typeof v === 'string' && Object.prototype.hasOwnProperty.call(STORE_NAMES, v);

/** PostgREST puede devolver numeric como cadena. */
function num(v: unknown): number | null {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

export const isHttpUrl = (v: unknown): v is string => {
  if (typeof v !== 'string') return false;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
};

/** Valida una fila; null si no sirve (sin título, tienda desconocida, precio o descuento absurdos, URL no http). */
export function parseDeal(row: unknown): Deal | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as Record<string, unknown>;
  const title = typeof r.game_title === 'string' ? r.game_title.trim() : '';
  const price = num(r.price);
  const discount = num(r.discount_pct);
  const regular = num(r.regular_price);
  const currency = typeof r.currency === 'string' ? r.currency.trim().toUpperCase() : '';
  if (!title || !isStoreId(r.store) || price == null || price < 0 || discount == null) return null;
  const seenAt = parseSeenAt(r.last_seen_at);
  // Filas de Nintendo ya guardadas con un descuento dudoso o sin comprobar.
  if (r.store === 'nintendo' && (discount > NINTENDO_MAX_DISCOUNT_PCT || (seenAt != null && seenAt < NINTENDO_TRUSTED_SINCE))) return null;
  if (discount < 1 || discount > 100 || !/^[A-Z]{3}$/.test(currency) || !isHttpUrl(r.url)) return null;
  return {
    key: `${r.store}|${title.toLowerCase()}`,
    title,
    store: r.store,
    price,
    regularPrice: regular != null && regular > price ? regular : null,
    discountPct: Math.round(discount),
    currency,
    url: r.url,
    imageUrl: isHttpUrl(r.image_url) ? r.image_url : undefined,
    seenAt,
    ...(r.kind === 'extra' && { extra: true }),
  };
}

function parseSeenAt(v: unknown): number | null {
  if (typeof v !== 'string' || v.trim() === '') return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : null;
}

/** Marca de la revisión de precios más reciente entre las ofertas (la última ejecución de la ingesta); null si ninguna la trae. */
export function latestSeen(deals: Deal[] | null | undefined): number | null {
  let best: number | null = null;
  for (const d of deals ?? []) if (d.seenAt != null && (best == null || d.seenAt > best)) best = d.seenAt;
  return best;
}

/** Valida la respuesta completa: descarta filas inválidas y duplicados; [] si no es una lista. */
export function parseDeals(body: unknown, max = 12): Deal[] {
  if (!Array.isArray(body)) return [];
  const seen = new Set<string>();
  const out: Deal[] = [];
  for (const row of body) {
    const d = parseDeal(row);
    if (!d || seen.has(d.key)) continue;
    seen.add(d.key);
    out.push(d);
    if (out.length >= max) break;
  }
  return out;
}

/** Etiqueta de la placa de una oferta destacada. */
export const dealSavingLabel = (d: Deal): string => `${d.discountPct} % menos`;

/** Portadas apaisadas (460×215) de Steam y GOG: llenan la tarjeta. Las de Xbox, PlayStation y Nintendo son verticales o cuadradas. */
const isWideCover = (url: string | undefined): boolean => !!url && /^https:\/\/[^/]*(?:steamstatic|gog-statics)\.com\//.test(url);

/** Portada de una tarjeta que junta varias ofertas del juego: la suya si es apaisada; si no, la apaisada de otra tienda. */
function groupCover(best: Deal, all: Deal[]): string | undefined {
  if (isWideCover(best.imageUrl)) return best.imageUrl;
  return all.find((d) => isWideCover(d.imageUrl))?.imageUrl ?? best.imageUrl ?? all.find((d) => d.imageUrl)?.imageUrl;
}

/**
 * Una sola oferta por juego, aunque haya varias tiendas, plataformas o ediciones (`gameKeyer`): la más barata (a igual
 * precio, la de mayor descuento; si no, la primera), con las demás tiendas en `alsoIn`. Conserva el orden de la primera
 * aparición. Monedas distintas no se comparan: quedan aparte.
 */
export function groupDeals(deals: Deal[]): Deal[] {
  const keyOf = gameKeyer(deals.map((d) => d.title));
  const groups = new Map<string, Deal[]>();
  for (const d of deals) {
    const k = `${keyOf(d.title)}|${d.currency}`;
    const g = groups.get(k);
    if (g) g.push(d);
    else groups.set(k, [d]);
  }
  return [...groups.values()].map((g) => {
    const best = g.reduce((a, b) => (b.price < a.price || (b.price === a.price && b.discountPct > a.discountPct) ? b : a));
    const alsoIn = [...new Set(g.map((d) => d.store))].filter((x) => x !== best.store);
    const versions = new Set(g.map((d) => dealFichaKey(d.title))).size > 1;
    const imageUrl = groupCover(best, g);
    return { ...best, ...(imageUrl && { imageUrl }), ...(alsoIn.length > 0 && { alsoIn }), ...(versions && { versions }) };
  });
}

/** «Steam», «Steam · también en Xbox y PlayStation» o «Steam · también en GOG · varias versiones». */
export function dealStores(d: Deal): string {
  const names = (d.alsoIn ?? []).map((x) => STORE_NAMES[x]);
  const tail = d.versions ? ' · varias versiones' : '';
  if (names.length === 0) return `${STORE_NAMES[d.store]}${tail}`;
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
  return `${STORE_NAMES[d.store]} · también en ${list}${tail}`;
}
