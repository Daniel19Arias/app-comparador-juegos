import type { Offer, StoreId } from '../stores/types';
import { byPrice, dominantCurrency, isExtra, type GameResult } from '../services/grouping';

export type PlatformFilter = 'all' | 'pc' | 'console';
export const PLATFORM_LABELS: Record<PlatformFilter, string> = { all: 'Todas', pc: 'PC', console: 'Consola' };
const CONSOLE_STORES: StoreId[] = ['xbox', 'playstation', 'nintendo'];
export const inPlatform = (id: StoreId, p: PlatformFilter): boolean => p === 'all' || (p === 'console') === CONSOLE_STORES.includes(id);

export type SortMode = 'relevance' | 'price' | 'savings';

export interface FilterState {
  sort: SortMode;
  /** Tiendas seleccionadas; vacío = todas. */
  stores: StoreId[];
  hideExtras: boolean;
  /** Plataforma: PC (Steam/Epic/GOG), consola (Xbox/PlayStation) o todas. */
  platform: PlatformFilter;
}

export const DEFAULT_FILTERS: FilterState = { sort: 'relevance', stores: [], hideExtras: false, platform: 'all' };

export const SORT_LABELS: Record<SortMode, string> = {
  relevance: 'Relevancia',
  price: 'Precio más bajo',
  savings: 'Mayor ahorro',
};

/** Ahorro % entre la oferta más cara y la mejor (solo misma moneda). null si no aplica. */
export function savingsPercent(game: GameResult): number | null {
  const best = game.best;
  if (!best || best.price == null) return null;
  const prices = game.offers
    .filter((o) => o.price != null && o.currency === best.currency)
    .map((o) => o.price as number);
  if (prices.length < 2) return null;
  const max = Math.max(...prices);
  if (max <= 0) return null;
  const pct = Math.round(((max - best.price) / max) * 100);
  return pct >= 5 ? pct : null;
}

/** Tiendas presentes en los resultados, en orden de aparición. */
export function availableStores(games: GameResult[]): StoreId[] {
  const seen = new Set<StoreId>();
  for (const g of games) for (const o of g.offers) seen.add(o.store);
  return [...seen];
}

/**
 * Deja solo las ofertas de las tiendas indicadas y recalcula `best`, el orden de ofertas y
 * `mixedCurrency` únicamente con lo que queda visible. null si no queda ninguna oferta.
 */
export function restrictToStores(game: GameResult, stores: StoreId[]): GameResult | null {
  if (stores.length === 0) return game;
  const kept = game.offers.filter((o) => stores.includes(o.store));
  if (kept.length === 0) return null;
  if (kept.length === game.offers.length) return game;
  const dom = dominantCurrency(kept);
  const inDom = (o: Offer) => o.currency === dom;
  const offers = [...kept.filter(inDom).sort(byPrice), ...kept.filter((o) => !inDom(o)).sort(byPrice)];
  const best = offers.find((o) => o.price != null && inDom(o)) ?? null;
  const mixedCurrency = offers.some((o) => o.price != null && !inDom(o));
  return { ...game, offers, best, mixedCurrency };
}

const STORES_OF = (g: GameResult, p: PlatformFilter): StoreId[] => [...new Set(g.offers.map((o) => o.store))].filter((s) => inPlatform(s, p));

/** Aplica filtros y orden sin tocar el array de entrada. El orden es estable (empates: relevancia). */
export function applyFilters(games: GameResult[], f: FilterState): GameResult[] {
  const visible: GameResult[] = [];
  for (const g of games) {
    if (f.hideExtras && isExtra(g.title)) continue;
    let base: GameResult | null = g;
    if (f.platform !== 'all') {
      const ids = STORES_OF(g, f.platform);
      base = ids.length ? restrictToStores(g, ids) : null;
    }
    const r = base && restrictToStores(base, f.stores);
    if (r) visible.push(r);
  }
  if (f.sort === 'relevance') return visible;
  const indexed = visible.map((g, i) => ({ g, i }));
  if (f.sort === 'price') {
    indexed.sort((a, b) => {
      const pa = a.g.best?.price ?? Infinity;
      const pb = b.g.best?.price ?? Infinity;
      return pa === pb ? a.i - b.i : pa - pb;
    });
  } else {
    indexed.sort((a, b) => {
      const sa = savingsPercent(a.g) ?? -1;
      const sb = savingsPercent(b.g) ?? -1;
      return sa === sb ? a.i - b.i : sb - sa;
    });
  }
  return indexed.map((x) => x.g);
}

export function toggleStore(stores: StoreId[], id: StoreId): StoreId[] {
  return stores.includes(id) ? stores.filter((s) => s !== id) : [...stores, id];
}

export const hasActiveFilters = (f: FilterState): boolean => f.stores.length > 0 || f.hideExtras || f.platform !== 'all';
