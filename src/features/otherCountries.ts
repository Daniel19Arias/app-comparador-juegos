import { groupOffers } from '../services/grouping';
import type { Offer } from '../stores/types';

export type CountryPriceStatus = 'ok' | 'none' | 'error';

export interface CountryPrice {
  code: string;
  name: string;
  status: CountryPriceStatus;
  /** Mejor oferta de esa región (solo con `status: 'ok'`), en su moneda original. */
  offer?: Offer;
}

/** Mejor oferta con precio del juego `key` entre las ofertas de una región; null si no aparece o no tiene precio. */
export function pickRegionalOffer(offers: Offer[], key: string, title: string): Offer | null {
  const group = groupOffers(offers, title).find((g) => g.key === key);
  const priced = (group?.offers ?? []).filter((o) => o.price != null);
  if (priced.length === 0) return null;
  return group?.best ?? priced.reduce((a, b) => ((b.price as number) < (a.price as number) ? b : a));
}

const hasPrice = (c: CountryPrice): boolean => c.status === 'ok' && c.offer != null && c.offer.price != null;

/**
 * Ordena por precio SIN convertir monedas: los precios con la misma moneda van juntos (monedas en orden de aparición)
 * y de menor a mayor; después los países sin precio y al final los que fallaron.
 */
export function sortCountryPrices(list: CountryPrice[]): CountryPrice[] {
  const ok = list.filter(hasPrice);
  const order: string[] = [];
  for (const c of ok) if (!order.includes(c.offer!.currency)) order.push(c.offer!.currency);
  ok.sort((a, b) => order.indexOf(a.offer!.currency) - order.indexOf(b.offer!.currency) || (a.offer!.price as number) - (b.offer!.price as number));
  const none = list.filter((c) => !hasPrice(c) && c.status !== 'error');
  const error = list.filter((c) => !hasPrice(c) && c.status === 'error');
  return [...ok, ...none, ...error];
}
