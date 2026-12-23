import { storeFetchJson } from '../lib/http';
import { StoreError } from './errors';
import type { StoreAdapter, Offer } from './types';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

const CURRENCY_BY_COUNTRY: Record<string, string> = { ES: 'EUR', US: 'USD', GB: 'GBP', MX: 'MXN' };

export const gogCurrency = (country: string): string => CURRENCY_BY_COUNTRY[country] ?? 'EUR';

/** Un producto del catálogo -> oferta; null si no se puede comprar o no tiene la forma esperada (se salta). */
function parseGogProduct(p: unknown, now: string): Offer | null {
  if (!isObj(p) || typeof p.title !== 'string' || !p.title.trim() || (typeof p.id !== 'string' && typeof p.id !== 'number')) return null;
  const money = isObj(p.price) && isObj(p.price.finalMoney) ? p.price.finalMoney : null;
  if (!money) return null; // sin precio (no a la venta, solo DLC sin ficha...)
  const raw = Number(money.amount);
  if (!Number.isFinite(raw) || typeof money.currency !== 'string') return null;
  const base = isObj(p.price) && isObj(p.price.baseMoney) ? Number(p.price.baseMoney.amount) : NaN;
  return {
    store: 'gog',
    gameTitle: p.title,
    storeGameId: String(p.id),
    price: raw, // 0 = gratis
    regularPrice: Number.isFinite(base) ? base : null,
    currency: money.currency,
    url: typeof p.storeLink === 'string' && /^https:\/\//i.test(p.storeLink) ? p.storeLink : `https://www.gog.com/es/game/${String(p.slug)}`,
    imageUrl:
      typeof p.coverHorizontal === 'string' ? p.coverHorizontal
      : typeof p.coverVertical === 'string' ? p.coverVertical
      : undefined,
    fetchedAt: now,
  };
}

/**
 * Convierte la respuesta del catálogo de GOG en ofertas. Un producto raro (sin precio, sin título...) se salta
 * para no perder el resto (antes una sola entrada así hacía fallar toda la búsqueda). Lanza StoreError('parse')
 * si falta `products` o si hay productos y NINGUNO tiene la forma esperada (el formato habría cambiado).
 */
export function parseGog(json: unknown, now = new Date().toISOString()): Offer[] {
  if (!isObj(json) || !Array.isArray(json.products)) throw new StoreError('parse', 'gog');
  const offers = json.products.map((p: unknown) => parseGogProduct(p, now)).filter((o): o is Offer => o !== null);
  if (offers.length === 0 && json.products.length > 0 && json.products.every((p: unknown) => !isObj(p) || typeof (p as Record<string, unknown>).title !== 'string' || !(p as Record<string, unknown>).title)) {
    throw new StoreError('parse', 'gog');
  }
  return offers;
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
    try {
      return parseGog(await storeFetchJson('gog', url, { signal }));
    } catch (e) {
      // Con algunas palabras («zelda») su buscador responde 400 en vez de una lista vacía: no lo tiene, no es una caída.
      if (e instanceof StoreError && e.kind === 'http' && /HTTP 400/.test(e.message)) return [];
      throw e;
    }
  },
};
