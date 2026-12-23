import { storeFetchJson } from '../lib/http';
import { StoreError } from './errors';
import type { StoreAdapter, Offer } from './types';

// Sin API oficial: se usa la misma consulta GraphQL que lanza la web de PlayStation Store al buscar
// (`web.np.playstation.com`, consulta persistida `getSearchResults`, método GET). Verificada con la red real (dic 2026).
// El hash identifica la consulta en el servidor de Sony: si Sony publica otra versión de su web, la consulta
// puede dejar de existir (error PersistedQueryNotFound -> StoreError 'parse', y el monitor «Stores health» avisa).
// Para actualizarlo: abrir store.playstation.com, buscar algo y copiar `sha256Hash` de la petición `getSearchResults`.
export const PS_SEARCH_HASH = '4df6284f982e57bec70f23c77e2c219dc792eb19af7fb3d3a81767aa3f1958aa';
const ENDPOINT = 'https://web.np.playstation.com/api/graphql/v1/op';
const PAGE_SIZE = 24;
const MAX_OFFERS = PAGE_SIZE;

// Solo juegos completos, paquetes y ediciones: se descartan DLC, mapas, trajes, monedas, etc.
const GAME_KINDS = new Set(['FULL_GAME', 'GAME_BUNDLE', 'PREMIUM_EDITION']);
const CURRENCY_BY_COUNTRY: Record<string, string> = { ES: 'EUR', US: 'USD', GB: 'GBP', MX: 'MXN', AR: 'ARS', CL: 'CLP', CO: 'COP' };
const SPANISH = new Set(['ES', 'MX', 'AR', 'CL', 'CO', 'PE', 'UY']);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Convierte "59,99 €" / "$69.99" / "1.299,00 €" en número; null si no es un precio (p. ej. "Gratis"). */
export function parsePsPrice(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const m = raw.match(/\d[\d.,]*/);
  if (!m) return null;
  const s = m[0];
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  const decimalSep = lastComma > lastDot ? ',' : '.';
  const n = Number(s.split(decimalSep === ',' ? '.' : ',').join('').replace(decimalSep, '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function currencyOf(raw: unknown, country: string): string {
  if (typeof raw === 'string') {
    if (raw.includes('€')) return 'EUR';
    if (raw.includes('£')) return 'GBP';
  }
  return CURRENCY_BY_COUNTRY[country] ?? 'EUR';
}

/** Convierte la respuesta de `universalSearch` en ofertas. Lanza StoreError('parse') si la forma es inválida. */
export function parsePlayStation(json: unknown, country = 'ES', now = new Date().toISOString()): Offer[] {
  if (!isObj(json) || !isObj(json.data) || !isObj(json.data.universalSearch) || !Array.isArray(json.data.universalSearch.results)) {
    throw new StoreError('parse', 'playstation');
  }
  const locale = `${SPANISH.has(country) ? 'es' : 'en'}-${country.toLowerCase()}`;
  const offers: Offer[] = [];
  for (const r of json.data.universalSearch.results) {
    if (!isObj(r) || r.__typename !== 'Product' || typeof r.id !== 'string' || typeof r.name !== 'string' || !r.name.trim()) continue;
    if (typeof r.storeDisplayClassification !== 'string' || !GAME_KINDS.has(r.storeDisplayClassification)) continue;
    const price = isObj(r.price) ? r.price : null;
    const base = parsePsPrice(price?.basePrice);
    const final = price?.isFree === true ? null : parsePsPrice(price?.discountedPrice) ?? base;
    const media = Array.isArray(r.media) ? r.media.filter(isObj) : [];
    const img = ['GAMEHUB_COVER_ART', 'MASTER'].map((role) => media.find((m) => m.role === role && typeof m.url === 'string')).find(Boolean);
    offers.push({
      store: 'playstation',
      gameTitle: r.name.trim(),
      storeGameId: r.id,
      price: final,
      regularPrice: base !== null && final !== null && base > final ? base : null,
      currency: currencyOf(price?.discountedPrice ?? price?.basePrice, country),
      url: `https://store.playstation.com/${locale}/product/${r.id}`,
      imageUrl: typeof img?.url === 'string' ? img.url : undefined,
      fetchedAt: now,
    });
    if (offers.length >= MAX_OFFERS) break;
  }
  return offers;
}

export const playstation: StoreAdapter = {
  id: 'playstation',
  name: 'PlayStation',
  async search(query, country = 'ES', signal) {
    const lang = SPANISH.has(country) ? 'es' : 'en';
    const variables = { countryCode: country, languageCode: lang, nextCursor: '', pageOffset: 0, pageSize: PAGE_SIZE, searchTerm: query };
    const extensions = { persistedQuery: { version: 1, sha256Hash: PS_SEARCH_HASH } };
    const url = `${ENDPOINT}?operationName=getSearchResults&variables=${encodeURIComponent(JSON.stringify(variables))}&extensions=${encodeURIComponent(JSON.stringify(extensions))}`;
    const data = await storeFetchJson('playstation', url, {
      signal,
      // Sin un content-type el servidor rechaza la petición (protección CSRF de Apollo).
      headers: { 'content-type': 'application/json', 'X-PSN-Store-Locale-Override': `${lang}-${country}` },
    });
    return parsePlayStation(data, country);
  },
};
