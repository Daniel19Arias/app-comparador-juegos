import { storeFetch } from '../lib/http';
import type { StoreAdapter, Offer } from './types';

// Endpoint público no oficial de GOG. Formato asumido (no verificado con red real):
// { products: [{ id, title, slug, url, image, price: { finalAmount | amount, isFree } }] }
export const gog: StoreAdapter = {
  id: 'gog',
  name: 'GOG',
  async search(query, country = 'ES') {
    try {
      const url =
        'https://embed.gog.com/games/ajax/filtered?mediaType=game' +
        `&search=${encodeURIComponent(query)}&countryCode=${country}&currencyCode=EUR`;
      const res = await storeFetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      const now = new Date().toISOString();
      return (data.products ?? []).map((p: any): Offer => {
        const raw = p.price?.isFree ? 0 : Number(p.price?.finalAmount ?? p.price?.amount);
        // La imagen viene sin esquema ("//images.gog.com/...")
        const image = typeof p.image === 'string' ? `https:${p.image}_product_card_v2_mobile_slider_639.jpg` : undefined;
        return {
          store: 'gog',
          gameTitle: p.title,
          storeGameId: String(p.id),
          price: Number.isFinite(raw) ? raw : null,
          currency: 'EUR',
          url: `https://www.gog.com${p.url ?? `/game/${p.slug}`}`,
          imageUrl: image,
          fetchedAt: now,
        };
      });
    } catch {
      // Tienda caída o respuesta inesperada: no rompe la comparación
      return [];
    }
  },
};
