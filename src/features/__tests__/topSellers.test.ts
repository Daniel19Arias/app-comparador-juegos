import { describe, expect, it } from 'vitest';
import { isGameAppDetails, parseTopSellers } from '../topSellers';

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
