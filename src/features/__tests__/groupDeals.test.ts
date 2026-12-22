import { describe, expect, it } from 'vitest';
import { dealStores, groupDeals, type Deal } from '../deals';

const d = (title: string, store: Deal['store'], price: number, discountPct = 50): Deal => ({ key: `${store}|${title}`, title, store, price, regularPrice: price * 2, currency: 'EUR', discountPct, url: 'https://x.test' });

describe('groupDeals', () => {
  it('CONTROL Ultimate Edition en 3 tiendas -> una sola tarjeta con la más barata y «también en»', () => {
    const r = groupDeals([d('CONTROL Ultimate Edition', 'steam', 5.99), d('CONTROL Ultimate Edition', 'xbox', 5.99), d('Control: Ultimate Edition', 'playstation', 5.99), d('Super Video Golf', 'xbox', 3), d('Super Video Golf', 'playstation', 2)]);
    expect(r.map((x) => [x.title, x.store, x.price])).toEqual([['CONTROL Ultimate Edition', 'steam', 5.99], ['Super Video Golf', 'playstation', 2]]);
    expect(dealStores(r[0])).toBe('Steam · también en Xbox y PlayStation');
    expect(dealStores(r[1])).toBe('PlayStation · también en Xbox');
  });
  it('ediciones distintas y monedas distintas no se mezclan; repetido en la misma tienda no añade «también»', () => {
    expect(groupDeals([d('Control', 'steam', 3), d('Control Ultimate Edition', 'steam', 6)])).toHaveLength(2);
    expect(groupDeals([d('Control', 'steam', 3), { ...d('Control', 'xbox', 3), currency: 'USD' }])).toHaveLength(2);
    const [g] = groupDeals([d('Golf', 'xbox', 3), d('Golf', 'xbox', 4)]);
    expect(dealStores(g)).toBe('Xbox');
  });
});
