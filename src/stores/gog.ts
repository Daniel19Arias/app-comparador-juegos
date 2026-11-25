import { storeFetchJson } from '../lib/http';
import { StoreError } from './errors';
import type { StoreAdapter, Offer } from './types';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

const CURRENCY_BY_COUNTRY: Record<string, string> = { ES: 'EUR', US: 'USD', GB: 'GBP', MX: 'MXN' };

export const gogCurrency = (country: string): string => CURRENCY_BY_COUNTRY[country] ?? 'EUR';

/** Convierte la respuesta del catálogo de GOG en ofertas. Lanza StoreError('parse') si la forma es inválida. */
export function parseGog(json: unknown, now = new Date().toISOString()): Offer[] {
  if (!isObj(json) || !Array.isArray(json.products)) throw new StoreError('parse', 'gog');
  return json.products.map((p: unknown): Offer => {
    if (!isObj(p) || typeof p.title !== 'string' || !p.title.trim() || (typeof p.id !== 'string' && typeof p.id !== 'number')) {
      throw new StoreError('parse', 'gog');
    }
    const money = isObj(p.price) && isObj(p.price.finalMoney) ? p.price.finalMoney : null;
    if (!money) throw new StoreError('parse', 'gog');
    const raw = Number(money.amount);
    if (!Number.isFinite(raw) || typeof money.currency !== 'string') throw new StoreError('parse', 'gog');
    const base = isObj(p.price) && isObj(p.price.baseMoney) ? Number(p.price.baseMoney.amount) : NaN;
    return {
      store: 'gog',
      gameTitle: p.title,
      storeGameId: String(p.id),
      price: raw, // 0 = gratis
      regularPrice: Number.isFinite(base) ? base : null,
      currency: money.currency,
      url: typeof p.storeLink === 'string' ? p.storeLink : `https://www.gog.com/es/game/${String(p.slug)}`,
      imageUrl:
        typeof p.coverHorizontal === 'string' ? p.coverHorizontal
        : typeof p.coverVertical === 'string' ? p.coverVertical
        : undefined,
      fetchedAt: now,
    };
  });
}

// Catálogo público no oficial de GOG (catalog.gog.com). El antiguo embed.gog.com/.../filtered
// ignoraba el término de búsqueda y devolvía siempre vacío (verificado con logs reales).
export const gog: StoreAdapter = {
  id: 'gog',
  name: 'GOG',
  async search(query, country = 'ES', signal) {
    const url =
      'https://catalog.gog.com/v1/catalog?limit=20&order=desc%3Ascore&productType=in%3Agame%2Cpack' +
      `&query=like%3A${encodeURIComponent(query)}&countryCode=${country}&locale=es-ES&currencyCode=${gogCurrency(country)}`;
    return parseGog(await storeFetchJson('gog', url, { signal }));
  },
};
