import { describe, expect, it, vi } from 'vitest';
import { StoreError } from '../../stores/errors';
import { buildFreeGameRow, epicStoreUrl, parseEpicFreeGames } from '../freeGames';
import { runFreeIngest } from '../freeGamesIngest';

// Fixtures inventados con la forma descrita (no verificada contra la red real).
const NOW = new Date('2026-11-25T12:00:00Z');
const free = {
  title: 'Juego Gratis', id: 'a1', productSlug: 'juego-gratis/home',
  keyImages: [{ type: 'Thumbnail', url: 'https://img/thumb.jpg' }, { type: 'OfferImageWide', url: 'https://img/wide.jpg' }],
  price: { totalPrice: { discountPrice: 0, originalPrice: 1999, currencyCode: 'EUR' } },
  promotions: {
    promotionalOffers: [{ promotionalOffers: [{ startDate: '2026-11-20T16:00:00Z', endDate: '2026-11-27T16:00:00Z', discountSetting: { discountPercentage: 0 } }] }],
    upcomingPromotionalOffers: [],
  },
};
const upcoming = {
  title: 'Futuro', id: 'b2', urlSlug: 'futuro', keyImages: [],
  price: { totalPrice: { discountPrice: 1999, originalPrice: 1999 } },
  promotions: { promotionalOffers: [], upcomingPromotionalOffers: [{ promotionalOffers: [{ startDate: '2026-12-01T16:00:00Z', endDate: '2026-12-08T16:00:00Z', discountSetting: { discountPercentage: 0 } }] }] },
};
const partial = {
  title: 'Rebaja', id: 'c3', productSlug: 'rebaja',
  price: { totalPrice: { discountPrice: 999, originalPrice: 1999 } },
  promotions: { promotionalOffers: [{ promotionalOffers: [{ startDate: '2026-11-20T16:00:00Z', endDate: '2026-11-27T16:00:00Z', discountSetting: { discountPercentage: 50 } }] }] },
};
const noImage = {
  title: 'Sin Imagen', id: 'd4', offerMappings: [{ pageSlug: 'sin-imagen' }],
  price: { totalPrice: { discountPrice: 0, originalPrice: 500 } },
  promotions: { promotionalOffers: [{ promotionalOffers: [{ startDate: '2026-11-20T16:00:00Z', endDate: '2026-11-27T16:00:00Z', discountSetting: { discountPercentage: 0 } }] }] },
};
const wrap = (elements: unknown) => ({ data: { Catalog: { searchStore: { elements } } } });

describe('parseEpicFreeGames', () => {
  it('solo devuelve los gratis ahora (excluye futuros y rebajas parciales)', () => {
    const r = parseEpicFreeGames(wrap([free, upcoming, partial, noImage]), NOW);
    expect(r.map((g) => g.title)).toEqual(['Juego Gratis', 'Sin Imagen']);
    expect(r[0]).toMatchObject({
      store: 'epic', storeGameId: 'a1', imageUrl: 'https://img/wide.jpg',
      url: 'https://store.epicgames.com/es-ES/p/juego-gratis', startsAt: '2026-11-20T16:00:00Z', endsAt: '2026-11-27T16:00:00Z',
    });
  });
  it('sin imagen -> imageUrl null; slug desde offerMappings', () => {
    const [g] = parseEpicFreeGames(wrap([noImage]), NOW);
    expect(g.imageUrl).toBeNull();
    expect(g.url).toBe(epicStoreUrl('sin-imagen'));
  });
  it('promoción caducada no cuenta', () => {
    expect(parseEpicFreeGames(wrap([{ ...free, price: { totalPrice: { discountPrice: 1999, originalPrice: 1999 } } }]), new Date('2026-11-28T00:00:00Z'))).toEqual([]);
  });
  it('tolera elementos incompletos y lista vacía', () => {
    expect(parseEpicFreeGames(wrap([null, {}, { title: 'x' }, 5]), NOW)).toEqual([]);
    expect(parseEpicFreeGames(wrap([]), NOW)).toEqual([]);
  });
  it.each([[null], [{}], [{ data: { Catalog: {} } }], [wrap('no')], ['texto']])('forma inválida -> parse error', (bad) => {
    try {
      parseEpicFreeGames(bad, NOW);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(StoreError);
      expect(e).toMatchObject({ kind: 'parse', store: 'epic' });
    }
  });
});

describe('filas de upsert', () => {
  it('buildFreeGameRow', () => {
    const [g] = parseEpicFreeGames(wrap([free]), NOW);
    expect(buildFreeGameRow(g, '2026-11-25T12:00:00.000Z')).toEqual({
      store_id: 'epic', store_game_id: 'a1', title: 'Juego Gratis', image_url: 'https://img/wide.jpg',
      url: 'https://store.epicgames.com/es-ES/p/juego-gratis', starts_at: '2026-11-20T16:00:00Z',
      ends_at: '2026-11-27T16:00:00Z', last_seen_at: '2026-11-25T12:00:00.000Z',
    });
  });
});

describe('runFreeIngest', () => {
  const fetchJson = async () => wrap([free, upcoming]);
  it('dry-run no escribe', async () => {
    const upsert = vi.fn();
    const n = await runFreeIngest({ fetchJson, upsert, dryRun: true, now: NOW, log: () => {} });
    expect(n).toBe(1);
    expect(upsert).not.toHaveBeenCalled();
  });
  it('escribe las filas con last_seen_at', async () => {
    const upsert = vi.fn();
    await runFreeIngest({ fetchJson, upsert, dryRun: false, now: NOW, log: () => {} });
    expect(upsert).toHaveBeenCalledOnce();
    expect(upsert.mock.calls[0][0][0]).toMatchObject({ store_game_id: 'a1', last_seen_at: NOW.toISOString() });
  });
  it('0 juegos no escribe ni falla', async () => {
    const upsert = vi.fn();
    expect(await runFreeIngest({ fetchJson: async () => wrap([]), upsert, dryRun: false, now: NOW, log: () => {} })).toBe(0);
    expect(upsert).not.toHaveBeenCalled();
  });
  it('formato inválido propaga el error y no escribe', async () => {
    const upsert = vi.fn();
    await expect(runFreeIngest({ fetchJson: async () => ({}), upsert, dryRun: false, now: NOW, log: () => {} })).rejects.toBeInstanceOf(StoreError);
    expect(upsert).not.toHaveBeenCalled();
  });
});
