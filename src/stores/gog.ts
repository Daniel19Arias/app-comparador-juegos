import { storeFetch } from '../lib/http';
import type { StoreAdapter, Offer } from './types';

// Catálogo público no oficial de GOG (catalog.gog.com). El antiguo embed.gog.com/.../filtered
// ignoraba el término de búsqueda y devolvía siempre vacío (verificado con logs reales).
// Formato asumido: { products: [{ id, slug, title, storeLink, coverHorizontal, price: { finalMoney: { amount, currency } } }] }
// Pendiente de verificar con una búsqueda real tras el despliegue.
export const gog: StoreAdapter = {
  id: 'gog',
  name: 'GOG',
  async search(query, country = 'ES') {
    try {
      const url =
        'https://catalog.gog.com/v1/catalog?limit=20&order=desc%3Ascore&productType=in%3Agame%2Cpack' +
        `&query=like%3A${encodeURIComponent(query)}&countryCode=${country}&locale=es-ES&currencyCode=EUR`;
      const res = await storeFetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      const now = new Date().toISOString();
      return (data.products ?? []).map((p: any): Offer => {
        const money = p.price?.finalMoney;
        const raw = Number(money?.amount);
        return {
          store: 'gog',
          gameTitle: p.title,
          storeGameId: String(p.id),
          price: Number.isFinite(raw) ? raw : null, // 0 = gratis
          currency: money?.currency ?? 'EUR',
          url: p.storeLink ?? `https://www.gog.com/es/game/${p.slug}`,
          imageUrl: p.coverHorizontal ?? p.coverVertical,
          fetchedAt: now,
        };
      });
    } catch {
      // Tienda caída o respuesta inesperada: no rompe la comparación
      return [];
    }
  },
};
