import type { Offer } from '../stores/types';
import { normalizeTitle } from '../services/grouping';
import type { FreeGame } from './freeGames';

export interface RegularPrice { regularPrice: number; currency: string }

/**
 * Precio habitual de un gratis de Epic a partir de la búsqueda de la propia tienda. El aviso del regalo (`freeGamesPromotions`) suele ser una
 * oferta aparte que vale 0 «de siempre»; el producto en venta, en cambio, sigue diciendo su precio normal. Solo vale si el título es
 * idéntico, ahora cuesta 0 (es lo que se regala) y no hay dos precios distintos: ante la duda, null y no se enseña nada.
 */
export function regularFromOffers(title: string, offers: Offer[]): RegularPrice | null {
  const wanted = normalizeTitle(title);
  const found = new Map<string, RegularPrice>();
  for (const o of offers) {
    if (o.store !== 'epic' || o.price !== 0 || o.regularPrice == null || !(o.regularPrice > 0) || !/^[A-Z]{3}$/.test(o.currency)) continue;
    if (wanted === '' || normalizeTitle(o.gameTitle) !== wanted) continue;
    found.set(`${o.regularPrice}|${o.currency}`, { regularPrice: o.regularPrice, currency: o.currency });
  }
  return found.size === 1 ? [...found.values()][0] : null;
}

/** ¿Hay que preguntar a Epic? Solo si es suyo y la base no trae ya el precio. */
export const needsRegularPrice = (g: FreeGame): boolean => g.store === 'epic' && g.regularPrice == null;
