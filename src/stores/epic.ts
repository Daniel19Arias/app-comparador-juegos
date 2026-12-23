import { sizedImage } from '../lib/imageSize';
import { storeFetchJson } from '../lib/http';
import { StoreError } from './errors';
import type { StoreAdapter, Offer } from './types';

// Endpoint GraphQL público no oficial de la tienda de Epic. Formato asumido (no verificado con red real).
const QUERY = `query($q:String!,$country:String!,$locale:String!){
  Catalog{searchStore(keywords:$q,count:20,country:$country,locale:$locale){
    elements{
      title id productSlug urlSlug
      keyImages{type url}
      price(country:$country){totalPrice{discountPrice originalPrice currencyCode currencyInfo{decimals}}}
    }
  }}
}`;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Fichas internas de Epic que su buscador deja ver y no se venden («Fortnite Android Audience», «(Pre-release access)»). */
const INTERNAL = /\baudience\b|generalaudience|\bpre-?release access\b|_QA_/i;

/** Convierte la respuesta GraphQL de Epic en ofertas. Lanza StoreError('parse') si la forma es inválida. */
export function parseEpic(json: unknown, now = new Date().toISOString()): Offer[] {
  const store = isObj(json) && isObj(json.data) && isObj(json.data.Catalog) ? json.data.Catalog.searchStore : undefined;
  const elements = isObj(store) ? store.elements : undefined;
  if (!Array.isArray(elements)) throw new StoreError('parse', 'epic');
  return elements.filter((e) => !(isObj(e) && typeof e.title === 'string' && INTERNAL.test(e.title))).map((e: unknown): Offer => {
    if (!isObj(e) || typeof e.title !== 'string' || !e.title.trim() || (typeof e.id !== 'string' && typeof e.id !== 'number')) {
      throw new StoreError('parse', 'epic');
    }
    const total = isObj(e.price) && isObj(e.price.totalPrice) ? e.price.totalPrice : null;
    const info = total && isObj(total.currencyInfo) ? total.currencyInfo : null;
    const decimals = typeof info?.decimals === 'number' ? info.decimals : 2;
    const slug = typeof e.productSlug === 'string' && e.productSlug ? e.productSlug : typeof e.urlSlug === 'string' ? e.urlSlug : '';
    const images = Array.isArray(e.keyImages) ? e.keyImages.filter(isObj) : [];
    const image = images.find((i) => i.type === 'Thumbnail') ?? images[0];
    return {
      store: 'epic',
      gameTitle: e.title,
      storeGameId: String(e.id),
      // Precio en unidades menores (céntimos) -> número
      price: total && typeof total.discountPrice === 'number' ? total.discountPrice / 10 ** decimals : null,
      regularPrice: total && typeof total.originalPrice === 'number' ? total.originalPrice / 10 ** decimals : null,
      currency: typeof total?.currencyCode === 'string' && total.currencyCode ? total.currencyCode : 'EUR',
      url: slug ? `https://store.epicgames.com/es-ES/p/${slug}` : 'https://store.epicgames.com/',
      imageUrl: typeof image?.url === 'string' ? sizedImage(image.url) : undefined,
      fetchedAt: now,
    };
  });
}

export const epic: StoreAdapter = {
  id: 'epic',
  name: 'Epic Games',
  async search(query, country = 'ES', signal) {
    return parseEpic(
      await storeFetchJson('epic', 'https://store.epicgames.com/graphql', {
        method: 'POST',
        signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: QUERY, variables: { q: query, country, locale: 'es-ES' } }),
      }),
    );
  },
};
