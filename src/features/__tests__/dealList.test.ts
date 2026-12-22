import { describe, expect, it } from 'vitest';
import type { Deal } from '../deals';
import { DEFAULT_DEAL_QUERY, dealQueryString, dealStoresCount, isAdultTitle, listDeals, parseDealQuery, showcaseDeals } from '../dealList';
import { isAddOn } from '../../services/grouping';

const deal = (title: string, store: Deal['store'], price: number, discountPct: number): Deal => ({
  key: `${store}|${title.toLowerCase()}`, title, store, price, regularPrice: null, discountPct, currency: 'EUR', url: 'https://x/',
});
const priced = (title: string, price: number, regularPrice: number, store: Deal['store'] = 'steam'): Deal => ({
  ...deal(title, store, price, Math.round((1 - price / regularPrice) * 100)), regularPrice,
});
const q = (o: Partial<typeof DEFAULT_DEAL_QUERY> = {}) => ({ ...DEFAULT_DEAL_QUERY, ...o });
const titles = (d: Deal[]) => d.map((x) => x.title);

describe('isAddOn (títulos reales de nuestras ofertas, dic 2026)', () => {
  it('reconoce packs, mejoras, trajes, pases y temas', () => {
    for (const t of [
      "DAVE THE DIVER - Ichiban's Holiday Content Pack", 'The Callisto Protocol™ - The Outer Way Skin Collection', 'Men of War: Assault Squad 2 - Deluxe Edition upgrade',
      'Resident Evil 0 Costume Pack 3', 'Automobilista 2 - Supercars Pack Pt2', 'Marathon Mejora Deluxe', 'ARC Raiders - Upgrade to Deluxe Edition',
      'CarX Drift Racing Online - Pack de Pegatinas Drift Pro', 'Street Fighter™ 6 - Character Pass (temporada 1)', 'Across the Obelisk - Starter Set',
      'Batman™: Arkham Knight - 1st Appearance Batman Skin', 'Half-Life: Alyx - Final Hours "Triage at Dawn" Theme', 'Black Myth: Wukong Mejora de la Edición Deluxe',
      'Kingdom Come: Deliverance II Gallant Huntsman’s Kit', 'Grim Dawn - Steam Loyalist Items Pack 2', 'Total War: WARHAMMER III - Bhashiva – Character Pack',
    ]) expect(isAddOn(t), t).toBe(true);
  });

  it('no confunde juegos con complementos', () => {
    for (const t of [
      'Minecraft Legends', 'Disco Elysium - The Final Cut', 'The Walking Dead: Season Two', 'Half-Life: Alyx', 'CONTROL Ultimate Edition', 'Sea of Stars: Sunset Edition',
      'Crack the Pack Opening Simulator', 'Fallout New Vegas', 'Packing Life', 'The Evil Within', 'Lies of P', 'Call of Duty®: Modern Warfare® III', 'Hello Kitty Island Adventure',
    ]) expect(isAddOn(t), t).toBe(false);
  });
});

describe('isAdultTitle', () => {
  it('solo títulos explícitos', () => {
    expect(isAdultTitle('Celeste & Luna: Hentai Puzzle 18+')).toBe(true);
    for (const t of ['Essex County', 'F1 2018', 'Forza Horizon 5', 'xXx is not a word here'.replace('xXx ', ''), 'Need for Speed 18']) expect(isAdultTitle(t), t).toBe(false);
  });
});

describe('listDeals', () => {
  const rows = [
    deal('CONTROL', 'steam', 3.99, 90), deal('CONTROL Ultimate Edition', 'xbox', 5.99, 85), deal('Celeste', 'gog', 4.99, 75),
    deal('Hades', 'steam', 12.49, 50), deal('Hades', 'gog', 11.99, 52), deal('SCUM Supporter Pack', 'steam', 0.5, 95), deal('Celeste & Luna: Hentai Puzzle 18+', 'steam', 0.99, 80),
  ];

  it('por defecto: los más conocidos primero (orden de la lista seguida), sin complementos ni títulos para adultos, una tarjeta por juego', () => {
    expect(titles(listDeals(rows, q()))).toEqual(['Hades', 'Celeste', 'CONTROL']);
    expect(titles(listDeals(rows, q({ sort: 'discount' })))).toEqual(['CONTROL', 'Celeste', 'Hades']);
  });

  it('ordena por precio y por título', () => {
    expect(titles(listDeals(rows, q({ sort: 'price' })))).toEqual(['CONTROL', 'Celeste', 'Hades']);
    expect(titles(listDeals(rows, q({ sort: 'title' })))).toEqual(['Celeste', 'CONTROL', 'Hades']);
  });

  it('el tope de precio mira el mejor precio del juego', () => {
    expect(titles(listDeals(rows, q({ max: 5 })))).toEqual(['Celeste', 'CONTROL']);
    expect(listDeals(rows, q({ max: 12 })).find((d) => d.title === 'Hades')?.price).toBe(11.99);
  });

  it('por tienda: solo sus ofertas y su precio, aunque otra lo tenga más barato', () => {
    const xbox = listDeals(rows, q({ store: 'xbox' }));
    expect(xbox).toHaveLength(1);
    expect(xbox[0]).toMatchObject({ store: 'xbox', price: 5.99 });
    expect(xbox[0].alsoIn).toBeUndefined();
  });

  it('los complementos se pueden pedir, y la lista original no cambia', () => {
    const before = titles(rows);
    expect(titles(listDeals(rows, q({ addOns: true, sort: 'discount' })))[0]).toBe('SCUM Supporter Pack');
    expect(titles(rows)).toEqual(before);
  });
});

describe('mayor ahorro y escaparate de la portada', () => {
  const rows = [
    priced('Barato pero minúsculo', 0.49, 4.99), priced('STAR WARS Jedi: Survivor™', 10.49, 69.99), priced('Battlefield™ 2042', 2.99, 59.99),
    priced('Dying Light 2: Stay Human Digital Extras Edition', 6.99, 69.99), priced('Dying Light 2 Stay Human: Reloaded Edition', 5.99, 59.99),
  ];
  it('ordena por lo que se deja de pagar, no por el porcentaje', () => {
    expect(titles(listDeals(rows, q({ sort: 'saving' })))[0]).toBe('Dying Light 2: Stay Human Digital Extras Edition');
    expect(titles(listDeals(rows, q())).at(-1)).toBe('Barato pero minúsculo');
  });
  it('descuento mínimo', () => {
    expect(titles(listDeals(rows, q({ min: 90 })))).not.toContain('STAR WARS Jedi: Survivor™'); // −85 %
  });
  it('el escaparate no enseña dos veces el mismo juego', () => {
    expect(titles(showcaseDeals(rows, 3))).toEqual(['STAR WARS Jedi: Survivor™', 'Battlefield™ 2042', 'Dying Light 2: Stay Human Digital Extras Edition']); // primero los conocidos
  });
});

describe('filtros en la dirección', () => {
  it('va y vuelve, y solo escribe lo que cambia', () => {
    const query = q({ store: 'gog', sort: 'price', max: 10, min: 50, addOns: true });
    expect(dealQueryString(query)).toBe('?tienda=gog&orden=price&max=10&dto=50&extras=1');
    expect(parseDealQuery({ tienda: 'gog', orden: 'price', max: '10', dto: '50', extras: '1' })).toEqual(query);
    expect(dealQueryString(q())).toBe('');
    expect(dealQueryString(q({ store: 'steam' }), true)).toBe('');
  });
  it('ignora lo que no vale', () => {
    expect(parseDealQuery({ tienda: 'amazon', orden: 'x', max: '7', dto: '-1', extras: 'si' })).toEqual(DEFAULT_DEAL_QUERY);
    expect(parseDealQuery({ tienda: 'constructor' })).toEqual(DEFAULT_DEAL_QUERY);
  });
});

describe('dealStoresCount', () => {
  it('de más a menos ofertas', () => {
    expect(dealStoresCount([deal('a', 'gog', 1, 10), deal('b', 'steam', 1, 10), deal('c', 'steam', 1, 10)])).toEqual([{ store: 'steam', count: 2 }, { store: 'gog', count: 1 }]);
  });
});
