import { useMemo } from 'react';
import tracked from '../../data/tracked-games.json';
import type { StoreId } from '../stores/types';
import { MATCH_ALL, matchRank, normalizeTitle } from '../services/grouping';
import { correctQuery, expandNickname } from '../services/searchQuery';
import { isDealExtra } from './dealExtras';
import { groupDeals, isStoreId, type Deal } from './deals';
import { dealGameKey } from './dealVariants';

/** Listado completo de ofertas (`/ofertas`, `/tienda/<id>`, `/rebajas`): qué se enseña y en qué orden. Todo se calcula en el dispositivo. */

export type DealSort = 'popular' | 'saving' | 'discount' | 'price' | 'title';
export const DEAL_SORTS: { id: DealSort; label: string }[] = [
  { id: 'popular', label: 'Populares' },
  { id: 'saving', label: 'Mayor ahorro' },
  { id: 'discount', label: 'Mayor descuento' },
  { id: 'price', label: 'Precio más bajo' },
  { id: 'title', label: 'A-Z' },
];

/** Topes de precio que se ofrecen (en la moneda de las ofertas). */
export const PRICE_CAPS = [5, 10, 20, 40] as const;
/** Descuentos mínimos que se ofrecen. */
export const MIN_DISCOUNTS = [50, 75, 90] as const;

export interface DealQuery {
  store: StoreId | 'all';
  sort: DealSort;
  /** Precio máximo; null = cualquiera. */
  max: number | null;
  /** Descuento mínimo (%); null = cualquiera. */
  min: number | null;
  /** Incluye packs, mejoras de edición, trajes y demás contenido que no es el juego. */
  addOns: boolean;
}

export const DEFAULT_DEAL_QUERY: DealQuery = { store: 'all', sort: 'popular', max: null, min: null, addOns: false };

/** Títulos explícitos para adultos: no se enseñan en los listados. */
const ADULT = /\b(?:hentai|nsfw|porno?|xxx|futanari|ecchi)\b|(?:^|\s)18\s?\+/i;
export const isAdultTitle = (title: string): boolean => ADULT.test(title);

const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
/** Lo que se deja de pagar respecto al precio habitual de la tienda. */
export const savedAmount = (d: Deal): number => (d.regularPrice == null ? 0 : d.regularPrice - d.price);

/**
 * Puesto de cada juego en la lista que seguimos (`tracked-games.json`: primero los más conocidos y después los más vendidos de Steam).
 * Los que no están van al final.
 */
const RANK = new Map<string, number>();
(tracked as { games: string[] }).games.forEach((title, i) => {
  const k = dealGameKey(title);
  if (!RANK.has(k)) RANK.set(k, i);
});
export const popularity = (title: string): number => RANK.get(dealGameKey(title)) ?? RANK.size;

const SORTERS: Record<DealSort, (a: Deal, b: Deal) => number> = {
  popular: (a, b) => popularity(a.title) - popularity(b.title) || savedAmount(b) - savedAmount(a),
  saving: (a, b) => savedAmount(b) - savedAmount(a) || b.discountPct - a.discountPct,
  discount: (a, b) => b.discountPct - a.discountPct || a.price - b.price,
  price: (a, b) => a.price - b.price || b.discountPct - a.discountPct,
  title: (a, b) => collator.compare(a.title, b.title),
};

/** Ofertas que cumplen la consulta, una tarjeta por juego y en el orden pedido. No toca la lista de entrada. */
export function listDeals(deals: Deal[], q: DealQuery): Deal[] {
  const rows = deals.filter((d) => (q.store === 'all' || d.store === q.store) && !isAdultTitle(d.title) && (q.addOns || !isDealExtra(d.title)));
  // Primero se agrupa y después se mira el precio: el que cuenta es el mejor de cada juego.
  const games = groupDeals(rows).filter((d) => (q.max == null || d.price <= q.max) && (q.min == null || d.discountPct >= q.min));
  return games.sort((a, b) => SORTERS[q.sort](a, b) || collator.compare(a.title, b.title));
}

/** Ofertas de los juegos que encajan con lo escrito (apodos, erratas y números incluidos), de más a menos parecidas. */
export function searchDeals(list: Deal[], text: string): Deal[] {
  if (normalizeTitle(text) === '') return list;
  const find = (wanted: string) => list.map((d) => ({ d, r: matchRank(d.title, wanted) })).filter((x) => x.r <= MATCH_ALL).sort((a, b) => a.r - b.r).map((x) => x.d);
  const direct = find(expandNickname(text) ?? text);
  if (direct.length > 0) return direct;
  const fixed = correctQuery(text);
  return fixed ? find(fixed) : [];
}

/** Hasta qué puesto de la lista cuenta como juego conocido en la portada. */
const SHOWCASE_RANK = 150;

/**
 * Escaparate de la portada: de los juegos más conocidos, los que más dinero ahorran, una tarjeta por juego (dos ediciones comparten las
 * cuatro primeras palabras: solo sale la primera). Si no llegan a `count`, se completa con los demás.
 */
export function showcaseDeals(deals: Deal[], count: number): Deal[] {
  const seen = new Set<string>();
  const all = listDeals(deals, { ...DEFAULT_DEAL_QUERY, sort: 'saving' }).filter((d) => {
    const k = normalizeTitle(d.title).split(' ').slice(0, 4).join(' ');
    return !seen.has(k) && !!seen.add(k);
  });
  const known = all.filter((d) => popularity(d.title) < SHOWCASE_RANK);
  return [...known, ...all.filter((d) => !known.includes(d))].slice(0, count);
}

/** Lo que enseña el inicio de la app: juegos conocidos con al menos la mitad de descuento; si no hay bastantes, cualquier oferta. null = cargando. */
export function useShowcase(deals: Deal[] | null): Deal[] | null {
  return useMemo(() => {
    if (!deals) return null;
    const big = showcaseDeals(deals.filter((d) => d.discountPct >= 50), SHOWCASE_COUNT);
    return big.length >= 5 ? big : showcaseDeals(deals, SHOWCASE_COUNT);
  }, [deals]);
}
const SHOWCASE_COUNT = 24;

const SORT_IDS = DEAL_SORTS.map((x) => x.id);
const oneOf = (v: string | undefined, allowed: readonly number[]): number | null => (v && allowed.includes(Number(v)) ? Number(v) : null);

/** Filtros de la dirección (`/ofertas?tienda=steam&orden=price&max=10&dto=50&extras=1`); lo que no vale se ignora. */
export function parseDealQuery(p: Record<string, string | undefined>): DealQuery {
  return {
    store: isStoreId(p.tienda) ? p.tienda : 'all',
    sort: SORT_IDS.find((x) => x === p.orden) ?? DEFAULT_DEAL_QUERY.sort,
    max: oneOf(p.max, PRICE_CAPS),
    min: oneOf(p.dto, MIN_DISCOUNTS),
    addOns: p.extras === '1',
  };
}

/** Lo contrario: solo lo que cambia respecto a lo normal. `fixedStore`: la tienda ya va en la ruta (`/tienda/steam`). */
export function dealQueryString(q: DealQuery, fixedStore = false): string {
  const p = new URLSearchParams();
  if (!fixedStore && q.store !== 'all') p.set('tienda', q.store);
  if (q.sort !== DEFAULT_DEAL_QUERY.sort) p.set('orden', q.sort);
  if (q.max != null) p.set('max', String(q.max));
  if (q.min != null) p.set('dto', String(q.min));
  if (q.addOns) p.set('extras', '1');
  const text = p.toString();
  return text ? `?${text}` : '';
}

/** Tiendas con ofertas, de más a menos. */
export function dealStoresCount(deals: Deal[]): { store: StoreId; count: number }[] {
  const n = new Map<StoreId, number>();
  for (const d of deals) n.set(d.store, (n.get(d.store) ?? 0) + 1);
  return [...n].map(([store, count]) => ({ store, count })).sort((a, b) => b.count - a.count);
}
