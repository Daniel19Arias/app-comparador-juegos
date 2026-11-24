import { storeFetchJson } from '../lib/http';
import { StoreError } from './errors';
import type { StoreAdapter, Offer } from './types';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Convierte la respuesta de storesearch en ofertas. Lanza StoreError('parse') si la forma es inválida. */
export function parseSteam(json: unknown, now = new Date().toISOString()): Offer[] {
  if (!isObj(json) || !Array.isArray(json.items)) throw new StoreError('parse', 'steam');
  return json.items.map((i: unknown): Offer => {
    if (!isObj(i) || typeof i.name !== 'string' || !i.name.trim() || (typeof i.id !== 'number' && typeof i.id !== 'string')) {
      throw new StoreError('parse', 'steam');
    }
    const p = isObj(i.price) ? i.price : null;
    if (p && (typeof p.final !== 'number' || typeof p.currency !== 'string')) throw new StoreError('parse', 'steam');
    return {
      store: 'steam',
      gameTitle: i.name,
      storeGameId: String(i.id),
      price: p ? (p.final as number) / 100 : null,
      regularPrice: p && typeof p.initial === 'number' ? p.initial / 100 : null,
      currency: p ? (p.currency as string) : 'EUR',
      url: `https://store.steampowered.com/app/${i.id}`,
      imageUrl: `https://cdn.cloudflare.steamstatic.com/steam/apps/${i.id}/header.jpg`,
      fetchedAt: now,
    };
  });
}

export const steam: StoreAdapter = {
  id: 'steam',
  name: 'Steam',
  async search(query, country = 'ES', signal) {
    const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&cc=${country}&l=spanish`;
    return parseSteam(await storeFetchJson('steam', url, { signal }));
  },
};
