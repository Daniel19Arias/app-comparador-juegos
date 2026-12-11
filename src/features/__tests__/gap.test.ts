import { describe, expect, it } from 'vitest';
import { gapToNext } from '../gap';

const o = (store: string, price: number | null, currency = 'EUR') => ({ store, price, currency }) as never;
describe('gapToNext', () => {
  it('diferencia con la siguiente tienda', () => {
    const offers = [o('gog', 10), o('steam', 12.5), o('epic', 20)];
    expect(gapToNext({ best: offers[0], offers })).toEqual({ amount: 2.5, currency: 'EUR', store: 'steam' });
  });
  it('null sin otra tienda comparable', () => {
    const offers = [o('gog', 10), o('steam', 12, 'USD'), o('epic', null)];
    expect(gapToNext({ best: offers[0], offers })).toBeNull();
    expect(gapToNext({ best: null, offers: [] })).toBeNull();
  });
});
