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
  it('monedas distintas no se mezclan; repetido en la misma tienda no añade «también»', () => {
    expect(groupDeals([d('Control', 'steam', 3), { ...d('Control', 'xbox', 3), currency: 'USD' }])).toHaveLength(2);
    const [g] = groupDeals([d('Golf', 'xbox', 3), d('Golf', 'xbox', 4)]);
    expect(dealStores(g)).toBe('Xbox');
  });
});

describe('groupDeals con variantes de plataforma y edición (títulos reales de featured_deals, 22-dic-2026)', () => {
  it('Battlefield 2042 (Xbox One, Series X|S y base) sale una vez, con el mejor precio y dónde está', () => {
    const r = groupDeals([
      d('Battlefield™ 2042 para Xbox One y Xbox Series X|S', 'xbox', 3.99, 95),
      d('Battlefield™ 2042 para Xbox One', 'xbox', 3.49, 95),
      d('Battlefield™ 2042', 'steam', 2.99, 95),
    ]);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ store: 'steam', price: 2.99, title: 'Battlefield™ 2042' });
    expect(dealStores(r[0])).toBe('Steam · también en Xbox'); // misma edición: no dice «varias versiones»
  });

  it('base y ediciones del mismo juego se juntan y se avisa de que hay varias versiones', () => {
    const r = groupDeals([
      d('Golf With Your Friends - Ultimate Edition', 'gog', 4.99),
      d('Golf With Your Friends - Starter Edition', 'gog', 2.39),
      d('Golf With Your Friends', 'steam', 1.49),
    ]);
    expect(r).toHaveLength(1);
    expect(dealStores(r[0])).toBe('Steam · también en GOG · varias versiones');
  });

  it('un DLC, un pack o una secuela NO se juntan con el juego', () => {
    const r = groupDeals([
      d('The Callisto Protocol™', 'steam', 5.89),
      d('The Callisto Protocol™ - Riot Bundle', 'steam', 0.97), // Steam lo clasifica como DLC
      d("Fell Seal: Arbiter's Mark", 'steam', 2.99),
      d("Fell Seal: Arbiter's Mark - Missions and Monsters", 'steam', 1.29), // DLC
      d('Alan Wake', 'steam', 1.29),
      d('Alan Wake 2', 'xbox', 19.99),
      d("Alan Wake's American Nightmare", 'steam', 0.87),
    ]);
    expect(r).toHaveLength(7);
    expect(r.every((x) => !x.alsoIn && !x.versions)).toBe(true);
  });
});
