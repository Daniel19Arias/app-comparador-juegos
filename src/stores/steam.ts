import { storeFetch } from '../lib/http';
import type { StoreAdapter, Offer } from './types';

export const steam: StoreAdapter = {
  id: 'steam',
  name: 'Steam',
  async search(query, country = 'ES') {
    const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&cc=${country}&l=spanish`;
    const res = await storeFetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.items ?? []).map((i: any): Offer => ({
      store: 'steam',
      gameTitle: i.name,
      storeGameId: String(i.id),
      price: i.price ? i.price.final / 100 : null,
      currency: i.price?.currency ?? 'EUR',
      url: `https://store.steampowered.com/app/${i.id}`,
      imageUrl: i.tiny_image,
      fetchedAt: new Date().toISOString(),
    }));
  },
};
