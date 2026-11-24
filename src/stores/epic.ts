import { storeFetch } from '../lib/http';
import type { StoreAdapter, Offer } from './types';

// Endpoint GraphQL público no oficial de la tienda de Epic. Formato asumido (no verificado con red real).
const QUERY = `query($q:String!,$country:String!,$locale:String!){
  Catalog{searchStore(keywords:$q,count:20,country:$country,locale:$locale){
    elements{
      title id productSlug urlSlug
      keyImages{type url}
      price(country:$country){totalPrice{discountPrice currencyCode currencyInfo{decimals}}}
    }
  }}
}`;

export const epic: StoreAdapter = {
  id: 'epic',
  name: 'Epic Games',
  async search(query, country = 'ES') {
    try {
      const res = await storeFetch('https://store.epicgames.com/graphql', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          query: QUERY,
          variables: { q: query, country, locale: 'es-ES' },
        }),
      });
      if (!res.ok) return [];
      const data = await res.json();
      const now = new Date().toISOString();
      const elements: any[] = data?.data?.Catalog?.searchStore?.elements ?? [];
      return elements.map((e): Offer => {
        const total = e.price?.totalPrice;
        const decimals = total?.currencyInfo?.decimals ?? 2;
        const slug = e.productSlug ?? e.urlSlug;
        const image = (e.keyImages ?? []).find((i: any) => i.type === 'Thumbnail') ?? e.keyImages?.[0];
        return {
          store: 'epic',
          gameTitle: e.title,
          storeGameId: String(e.id),
          // Precio en unidades menores (céntimos) -> número
          price: typeof total?.discountPrice === 'number' ? total.discountPrice / 10 ** decimals : null,
          currency: total?.currencyCode || 'EUR',
          url: slug ? `https://store.epicgames.com/es-ES/p/${slug}` : 'https://store.epicgames.com/',
          imageUrl: image?.url,
          fetchedAt: now,
        };
      });
    } catch {
      // Tienda caída o respuesta inesperada: no rompe la comparación
      return [];
    }
  },
};
