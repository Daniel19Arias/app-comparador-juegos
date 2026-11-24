import { storeFetch } from '../lib/http';
import type { StoreAdapter, Offer } from './types';

// Sin API oficial: se lee el estado embebido (__NEXT_DATA__) de la página de búsqueda de PS Store.
// Best effort: si Sony cambia el formato devuelve [].
const CURRENCY_BY_COUNTRY: Record<string, string> = { ES: 'EUR', US: 'USD', GB: 'GBP', MX: 'MXN' };

/** Convierte "69,99 €" / "$69.99" en número; null si no es un precio (p. ej. "Gratis"). */
function parsePrice(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const m = raw.match(/\d[\d.,]*/);
  if (!m) return null;
  const s = m[0];
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  const decimalSep = lastComma > lastDot ? ',' : '.';
  const normalized = s
    .split(decimalSep === ',' ? '.' : ',').join('')
    .replace(decimalSep, '.');
  const n = Number(normalized);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export const playstation: StoreAdapter = {
  id: 'playstation',
  name: 'PlayStation',
  async search(query, country = 'ES', signal) {
    try {
      const locale = `${country === 'US' ? 'en' : 'es'}-${country.toLowerCase()}`;
      const res = await storeFetch(`https://store.playstation.com/${locale}/search/${encodeURIComponent(query)}`, { signal });
      if (!res.ok) return [];
      const html = await res.text();
      const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
      if (!m) return [];
      const apollo = JSON.parse(m[1])?.props?.apolloState ?? {};
      return Object.entries(apollo)
        .filter(([key, v]: [string, any]) => key.startsWith('Product:') && v?.name)
        .slice(0, 10)
        .map(([, p]: [string, any]): Offer => ({
          store: 'playstation',
          gameTitle: p.name,
          storeGameId: String(p.id),
          price: parsePrice(p.price?.discountedPrice ?? p.price?.basePrice),
          currency: p.price?.currencyCode ?? CURRENCY_BY_COUNTRY[country] ?? 'EUR',
          url: `https://store.playstation.com/${locale}/product/${p.id}`,
          imageUrl: (p.media ?? []).find((x: any) => x?.role === 'MASTER')?.url,
          fetchedAt: new Date().toISOString(),
        }));
    } catch {
      return [];
    }
  },
};
