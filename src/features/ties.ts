import type { GameResult } from '../services/grouping';
import type { Offer, StoreId } from '../stores/types';
import { STORE_NAMES } from '../theme/stores';

const cents = (n: number): number => Math.round(n * 100);

/** Ofertas que comparten el mejor precio (misma moneda, al céntimo), la principal primero. Sin mejor precio, []. */
export function bestOffers(offers: Offer[], best: Offer | null): Offer[] {
  if (!best || best.price == null) return [];
  const price = cents(best.price);
  return [best, ...offers.filter((o) => o !== best && o.store !== best.store && o.price != null && o.currency === best.currency && cents(o.price) === price)];
}

/** «Steam», «Steam y Xbox», «Steam, Xbox y PlayStation». */
export function storeNames(stores: StoreId[]): string {
  const names = [...new Set(stores)].map((x) => STORE_NAMES[x]);
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

/** Tiendas con el mejor precio de un juego, escritas en una frase. */
export const bestStoresText = (game: Pick<GameResult, 'offers' | 'best'>): string => {
  const tied = bestOffers(game.offers, game.best).map((o) => o.store);
  return storeNames(tied.length > 0 ? tied : game.best ? [game.best.store] : []);
};
