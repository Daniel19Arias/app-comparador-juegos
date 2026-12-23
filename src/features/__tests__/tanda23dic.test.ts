import { describe, expect, it } from 'vitest';
import { baseVariantKey, displayTitle, groupOffers } from '../../services/grouping';
import type { Offer } from '../../stores/types';
import { isDealExtra } from '../dealExtras';
import { DEFAULT_DEAL_QUERY, listDeals, type DealSort } from '../dealList';
import { dealStores, parseDeal, type Deal } from '../deals';
import { gameFaq } from '../faq';
import { regularFromOffers } from '../freePrice';
import { bestOffers, bestStoresText, storeNames } from '../ties';

const offer = (store: Offer['store'], price: number | null, regularPrice: number | null = null, gameTitle = 'ELDEN RING', currency = 'EUR'): Offer =>
  ({ store, gameTitle, storeGameId: `${store}${gameTitle}${price}`, price, regularPrice, currency, url: 'https://x.test', fetchedAt: '2026-12-23T00:00:00Z' });
const deal = (title: string, store: Deal['store'], price: number): Deal =>
  ({ key: `${store}|${title.toLowerCase()}`, title, store, price, regularPrice: price * 2, discountPct: 50, currency: 'EUR', url: 'https://x.test' });
const dlc = (title: string, store: Deal['store'], price: number): Deal => ({ ...deal(title, store, price), extra: true });

describe('precio habitual del gratis (respuesta real de Epic para Dungeon Clawler, 23-dic-2026)', () => {
  const real = [offer('epic', 0, 13.49, 'Dungeon Clawler'), offer('epic', 0, 0, 'Dungeon Clawler'), offer('epic', 4.99, 4.99, 'Dungeon Clawler Soundtrack')];
  it('sale de la ficha en venta, no de la oferta del regalo (0/0) ni de la banda sonora', () => {
    expect(regularFromOffers('Dungeon Clawler', real)).toEqual({ regularPrice: 13.49, currency: 'EUR' });
  });
  it('sin dato fiable no hay precio', () => {
    expect(regularFromOffers('Dungeon Clawler', real.slice(1))).toBeNull(); // Epic solo da 0
    expect(regularFromOffers('Dungeon', real)).toBeNull(); // otro título
    expect(regularFromOffers('Dungeon Clawler', [offer('epic', 13.49, 13.49, 'Dungeon Clawler')])).toBeNull(); // no es lo que se regala
    expect(regularFromOffers('Dungeon Clawler', [offer('steam', 0, 13.49, 'Dungeon Clawler')])).toBeNull(); // otra tienda
    expect(regularFromOffers('Dungeon Clawler', [...real, offer('epic', 0, 19.99, 'Dungeon Clawler')])).toBeNull(); // dos precios distintos
    expect(regularFromOffers('', [offer('epic', 0, 5, '™')])).toBeNull();
  });
});

describe('/ofertas A-Z: variantes, DLC y packs (títulos reales de featured_deals, 23-dic-2026)', () => {
  const rows = [
    deal('7 Days to Die', 'steam', 24.19), deal('7 Days to Die - Console Edition (Game Preview)', 'xbox', 24.74), deal('7 Days to Die (Game Preview)', 'xbox', 35.59),
    deal('7 Days to Die - Console Edition', 'playstation', 25.99),
    deal('A Little to the Left', 'steam', 5.99), dlc('A Little to the Left: Cupboards & Drawers', 'steam', 4.49), deal('A Little to the Left: Extra Tidy Bundle', 'playstation', 14.84),
    deal('Age of Empires II: Definitive Edition', 'steam', 9.99),
    deal('Age of Empires IV: Anniversary Edition', 'steam', 19.99), dlc('Age of Empires IV:  The Sultans Ascend', 'steam', 5.24), dlc('Age of Empires IV: Knights of Cross and Rose', 'steam', 8.99),
    deal('Hollow Knight', 'gog', 7.49), deal('Hollow Knight: Silksong', 'steam', 15.99),
    deal('Space Engineers 2', 'steam', 23.99), dlc('Space Engineers 2 Pioneer Edition', 'steam', 11.99),
  ];
  const list = (o: Partial<typeof DEFAULT_DEAL_QUERY>) => listDeals(rows, { ...DEFAULT_DEAL_QUERY, ...o });
  const games = ['7 Days to Die', 'A Little to the Left', 'Age of Empires II: Definitive Edition', 'Age of Empires IV: Anniversary Edition', 'Hollow Knight', 'Hollow Knight: Silksong', 'Space Engineers 2'];

  it('una tarjeta por juego, sin DLC ni packs, y las secuelas siguen ahí', () => {
    expect(list({ sort: 'title' }).map((d) => d.title)).toEqual(games);
  });
  it('el orden no cambia QUÉ sale: los mismos juegos en todos', () => {
    for (const sort of ['popular', 'saving', 'discount', 'price', 'title'] as DealSort[]) expect(list({ sort }).map((d) => d.title).sort(), sort).toEqual([...games].sort());
  });
  it('7 Days to Die: el mejor precio y dónde más está', () => {
    const [d] = list({ sort: 'title' });
    expect(d).toMatchObject({ store: 'steam', price: 24.19 });
    expect(dealStores(d)).toBe('Steam · también en Xbox y PlayStation · varias versiones');
  });
  it('con la casilla marcada vuelven los DLC y los packs, cada uno en su tarjeta', () => {
    const all = list({ sort: 'title', addOns: true }).map((d) => d.title);
    expect(all).toEqual(expect.arrayContaining(['A Little to the Left: Cupboards & Drawers', 'A Little to the Left: Extra Tidy Bundle', 'Age of Empires IV:  The Sultans Ascend']));
  });
  it('no confunde juegos con contenido adicional', () => {
    for (const t of [
      'Hollow Knight: Silksong', 'Far Cry 3 - Blood Dragon', 'RoboCop: Rogue City - Unfinished Business', 'Subnautica: Below Zero', 'L.A. Noire: The VR Case Files', 'The Walking Dead: Season Two',
      'ELDEN RING NIGHTREIGN', 'Sea of Stars: Sunset Edition', 'Hotline Miami Collection', 'Halo: The Master Chief Collection', 'House Flipper 2', 'Papers, Please',
    ]) expect(isDealExtra({ title: t }), t).toBe(false);
  });
  it('lo que Steam llama DLC se oculta aunque el nombre no lo diga; sin comprobar, se enseña', () => {
    const row = { game_title: 'Age of Empires IV:  The Sultans Ascend', store: 'steam', price: 5.24, regular_price: 14.99, discount_pct: 65, currency: 'EUR', url: 'https://x.test' };
    const shown = (kind: unknown) => listDeals([parseDeal({ ...row, kind })!], DEFAULT_DEAL_QUERY).length;
    expect([shown('extra'), shown('game'), shown(null), shown(undefined)]).toEqual([0, 1, 1, 1]);
  });
  it('«(Game Preview)» no hace otro juego; «(2005)» sí', () => {
    expect(baseVariantKey('Phasmophobia (Versión preliminar del juego)')).toBe('phasmophobia');
    expect(displayTitle('Manor Lords (Game Preview)')).toBe('Manor Lords');
    expect(baseVariantKey('Resident Evil 4 (2005)')).toBe('resident evil 4 2005');
  });
  it('la ficha conserva cada tienda y versión', () => {
    const [g] = groupOffers([offer('steam', 11, null, 'Phasmophobia'), offer('xbox', 12, null, 'Phasmophobia (Game Preview)')], 'phasmophobia', { joinVariants: true });
    expect(g.offers.map((o) => o.store)).toEqual(['steam', 'xbox']);
  });
});

describe('empate en el mejor precio', () => {
  const steam = offer('steam', 38.99, 59.99), xbox = offer('xbox', 38.99, 59.99), ps = offer('playstation', 38.99, 59.99), gog = offer('gog', 45);
  it('nombra todas las tiendas empatadas, con la principal primero', () => {
    expect(bestOffers([steam, xbox, ps, gog], steam)).toEqual([steam, xbox, ps]);
    expect(bestStoresText({ offers: [steam, xbox, ps, gog], best: steam })).toBe('Steam, Xbox y PlayStation');
    expect(bestStoresText({ offers: [steam, gog], best: steam })).toBe('Steam');
    expect(storeNames(['steam', 'xbox'])).toBe('Steam y Xbox');
  });
  it('un céntimo o la moneda deshacen el empate; sin precio no hay mejor', () => {
    expect(bestOffers([steam, offer('xbox', 39), offer('gog', 38.99, null, 'ELDEN RING', 'USD')], steam)).toEqual([steam]);
    expect(bestOffers([offer('epic', null)], null)).toEqual([]);
  });
  it('las preguntas frecuentes no afirman una sola tienda', () => {
    const faq = gameFaq('ELDEN RING', [steam, xbox, ps, gog], steam, null, null, null);
    expect(faq[0].a).toMatch(/en Steam, Xbox y PlayStation, al mismo precio: 38,99.€ \(la siguiente tienda cobra 45,00.€\)/);
    expect(faq[1].a).toContain('Steam, Xbox y PlayStation lo venden un 35 %');
  });
  it('si solo una de las empatadas está rebajada, se dice cuál', () => {
    const full = offer('steam', 38.99);
    expect(gameFaq('ELDEN RING', [full, xbox], full, null, null, null)[1].a).toContain('Sí: Xbox lo vende un 35 %');
  });
});
