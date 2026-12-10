import { describe, expect, it } from 'vitest';
import { parseTopSellers } from '../topSellers';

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
