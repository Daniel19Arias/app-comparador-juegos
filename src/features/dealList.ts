import type { StoreId } from '../stores/types';
import { normalizeTitle } from '../services/grouping';
import { groupDeals, isStoreId, type Deal } from './deals';

/** Listado completo de ofertas (`/ofertas`, `/tienda/<id>`, `/rebajas`): qué se enseña y en qué orden. Todo se calcula en el dispositivo. */

export type DealSort = 'saving' | 'discount' | 'price' | 'title';
export const DEAL_SORTS: { id: DealSort; label: string }[] = [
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

export const DEFAULT_DEAL_QUERY: DealQuery = { store: 'all', sort: 'saving', max: null, min: null, addOns: false };

/**
 * Contenido que no es un juego: packs, mejoras, pases, trajes, temas… Solo con palabras inequívocas y en su sitio (al final o tras
 * un guion o dos puntos): «Minecraft Legends» o «Disco Elysium - The Final Cut» son juegos.
 */
const ADD_ON = [
  /\b(?:dlc|soundtrack|artbook|art book|skins?|costumes?|supporter|cosmetics?|cosmeticos?|atuendos?|vestimenta|pegatinas|music pack|weapon pack|character pack|expansion pack|starter (?:set|kit)|season pass|expansion pass|character pass|access pass|pase de (?:temporada|expansion|personajes))\b/,
  /\b(?:upgrade|mejora)\b(?! your)/,
  /\bpacks?(?: (?:pt)?\d+)?$/,
  /\bpack de\b/,
  /\b(?:theme|kit|job set|items pack \d+)$/,
];

/** ¿Es un complemento (pack, mejora, traje…) y no un juego? */
export function isAddOn(title: string): boolean {
  const t = normalizeTitle(title);
  return ADD_ON.some((re) => re.test(t));
}

/** Títulos explícitos para adultos: no se enseñan en los listados. */
const ADULT = /\b(?:hentai|nsfw|porno?|xxx|futanari|ecchi)\b|(?:^|\s)18\s?\+/i;
export const isAdultTitle = (title: string): boolean => ADULT.test(title);

const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
/** Lo que se deja de pagar respecto al precio habitual de la tienda. */
export const savedAmount = (d: Deal): number => (d.regularPrice == null ? 0 : d.regularPrice - d.price);

const SORTERS: Record<DealSort, (a: Deal, b: Deal) => number> = {
  saving: (a, b) => savedAmount(b) - savedAmount(a) || b.discountPct - a.discountPct,
  discount: (a, b) => b.discountPct - a.discountPct || a.price - b.price,
  price: (a, b) => a.price - b.price || b.discountPct - a.discountPct,
  title: (a, b) => collator.compare(a.title, b.title),
};

/** Ofertas que cumplen la consulta, una tarjeta por juego y en el orden pedido. No toca la lista de entrada. */
export function listDeals(deals: Deal[], q: DealQuery): Deal[] {
  const rows = deals.filter((d) => (q.store === 'all' || d.store === q.store) && !isAdultTitle(d.title) && (q.addOns || !isAddOn(d.title)));
  // Primero se agrupa y después se mira el precio: el que cuenta es el mejor de cada juego.
  const games = groupDeals(rows).filter((d) => (q.max == null || d.price <= q.max) && (q.min == null || d.discountPct >= q.min));
  return games.sort((a, b) => SORTERS[q.sort](a, b) || collator.compare(a.title, b.title));
}

/**
 * Escaparate de la portada: las que más dinero ahorran, una por juego. Dos productos del mismo juego («Dying Light 2…» en dos
 * ediciones) comparten las cuatro primeras palabras: solo sale el primero.
 */
export function showcaseDeals(deals: Deal[], count: number): Deal[] {
  const seen = new Set<string>();
  const out: Deal[] = [];
  for (const d of listDeals(deals, DEFAULT_DEAL_QUERY)) {
    const k = normalizeTitle(d.title).split(' ').slice(0, 4).join(' ');
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(d);
    if (out.length === count) break;
  }
  return out;
}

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
