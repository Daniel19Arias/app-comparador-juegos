import { describe, expect, it } from 'vitest';
import { isGameAppDetails, parseTopSellers, steamCover } from '../topSellers';

describe('parseTopSellers', () => {
  it('lee el formato real de featuredcategories', () => {
    const r = parseTopSellers({ top_sellers: { items: [
      { id: 10, name: ' Juego A ', final_price: 2999, currency: 'EUR', discount_percent: 25 },
      { id: 11, name: 'Gratis', final_price: 0, currency: 'EUR', discount_percent: 0 },
      { id: 'x', name: 'Roto' },
    ] } });
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ id: '10', title: 'Juego A', price: 29.99, discountPct: 25 });
    expect(r[1].price).toBeNull();
  });
  it('basura -> []', () => {
    expect(parseTopSellers(null)).toEqual([]);
    expect(parseTopSellers({ top_sellers: {} })).toEqual([]);
  });
});

describe('solo videojuegos', () => {
  it('quita paquetes y filas repetidas', () => {
    const it0 = { id: 1, type: 0, name: 'A' };
    expect(parseTopSellers({ top_sellers: { items: [it0, it0, { id: 2, type: 2, name: 'Pack' }] } }).map((g) => g.id)).toEqual(['1']);
  });
  it('el hardware no es un juego', () => {
    expect(isGameAppDetails({ '1': { data: { type: 'game' } } }, '1')).toBe(true);
    expect(isGameAppDetails({ '1675200': { data: { type: 'hardware' } } }, '1675200')).toBe(false);
    expect(isGameAppDetails(null, '1')).toBe(false);
  });
});

describe('portada de Steam (EA SPORTS FC 27 y Defilade salían sin imagen)', () => {
  const hashed = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4080220/ff6a3779f1ca83aae8ad3878454f6c11008ea24d/header.jpg?t=1797596813';
  it('usa el header_image con hash que da el feed', () => {
    expect(steamCover(4080220, hashed)).toBe(hashed);
    const [g] = parseTopSellers({ top_sellers: { items: [{ id: 4080220, name: 'EA SPORTS FC™ 27', type: 0, final_price: 6999, currency: 'EUR', discount_percent: 0, header_image: hashed }] } });
    expect(g.imageUrl).toBe(hashed);
  });
  it('sin header_image o con uno que no es de Steam/https: ruta clásica (nunca una imagen ajena)', () => {
    const classic = 'https://cdn.cloudflare.steamstatic.com/steam/apps/620/header.jpg';
    for (const bad of [undefined, null, 5, '', 'no es url', 'http://shared.akamai.steamstatic.com/x.jpg', 'https://evil.test/x.jpg', 'https://steamstatic.com.evil.test/x.jpg']) {
      expect(steamCover(620, bad)).toBe(classic);
    }
  });
});
