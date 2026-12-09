import { describe, expect, it } from 'vitest';
import { StoreError } from '../errors';
import { parseGog, gogCurrency } from '../gog';
import { parseXboxIds, parseXboxProducts } from '../xbox';
import { parsePlayStation, parsePsPrice } from '../playstation';
import { parseSteam } from '../steam';
import { parseEpic } from '../epic';

describe('parseGog', () => {
  const json = {
    products: [
      { id: '1', slug: 'witcher', title: 'The Witcher', storeLink: 'https://www.gog.com/game/witcher', price: { finalMoney: { amount: '9.99', currency: 'EUR' } } },
    ],
  };
  it('parsea productos', () => {
    const [o] = parseGog(json);
    expect(o).toMatchObject({ store: 'gog', gameTitle: 'The Witcher', storeGameId: '1', price: 9.99, currency: 'EUR' });
  });
  it('vacío legítimo -> []', () => expect(parseGog({ products: [] })).toEqual([]));
  it('forma inválida o título vacío -> StoreError parse', () => {
    expect(() => parseGog({})).toThrow(StoreError);
    expect(() => parseGog({ products: [{ id: 1, title: '', price: { finalMoney: { amount: '1', currency: 'EUR' } } }] })).toThrow(StoreError);
  });
  it('un producto sin precio o sin forma se salta sin perder el resto', () => {
    const ok = json.products[0];
    const noPrice = { id: '2', title: 'Pronto', price: {} };
    const out = parseGog({ products: [noPrice, ok, null, { id: '3', title: 'Raro', price: { finalMoney: { amount: 'x', currency: 'EUR' } } }] });
    expect(out.map((o) => o.gameTitle)).toEqual(['The Witcher']);
    expect(parseGog({ products: [noPrice] })).toEqual([]); // hay forma de producto: no es un cambio de formato
  });
  it('mapa país -> moneda', () => {
    expect(gogCurrency('US')).toBe('USD');
    expect(gogCurrency('XX')).toBe('EUR');
  });
});

describe('parseXbox', () => {
  it('extrae ids de juegos del autosuggest', () => {
    const json = { Results: [{ ProductFamilyName: 'Games', Products: [{ ProductId: 'A1', Type: 'Game', Title: 'X' }, { ProductId: 'B2', Type: 'DLC', Title: 'Y' }] }] };
    expect(parseXboxIds(json)).toEqual(['A1']);
    expect(() => parseXboxIds({})).toThrow(StoreError);
  });
  it('parsea productos', () => {
    const json = {
      Products: [{
        ProductId: 'A1',
        LocalizedProperties: [{ ProductTitle: 'Halo', Images: [{ ImagePurpose: 'Poster', Uri: '//img/x.png' }] }],
        DisplaySkuAvailabilities: [{ Availabilities: [{ OrderManagementData: { Price: { ListPrice: 59.99, CurrencyCode: 'EUR' } } }] }],
      }],
    };
    const [o] = parseXboxProducts(json, 'ES');
    expect(o).toMatchObject({ gameTitle: 'Halo', price: 59.99, currency: 'EUR', imageUrl: 'https://img/x.png' });
  });
  it('título vacío -> parse', () => {
    expect(() => parseXboxProducts({ Products: [{ ProductId: 'A', LocalizedProperties: [{ ProductTitle: '' }] }] })).toThrow(StoreError);
  });
});

describe('parseSteam / parseEpic', () => {
  it('steam', () => {
    const [o] = parseSteam({ items: [{ id: 10, name: 'CS', price: { final: 1999, currency: 'EUR' } }, ] });
    expect(o.price).toBe(19.99);
    expect(() => parseSteam({ nope: 1 })).toThrow(StoreError);
  });
  it('epic', () => {
    const json = { data: { Catalog: { searchStore: { elements: [{ id: 'e1', title: 'Fortnite', price: { totalPrice: { discountPrice: 1500, currencyCode: 'EUR', currencyInfo: { decimals: 2 } } } }] } } } };
    expect(parseEpic(json)[0].price).toBe(15);
    expect(() => parseEpic({ data: {} })).toThrow(StoreError);
  });
});

describe('regularPrice', () => {
  it('steam: initial/100; ausente -> null', () => {
    const [a, b] = parseSteam({ items: [
      { id: 1, name: 'A', price: { initial: 3999, final: 1999, currency: 'EUR' } },
      { id: 2, name: 'B', price: { final: 500, currency: 'EUR' } },
    ] });
    expect(a.regularPrice).toBe(39.99);
    expect(b.regularPrice).toBeNull();
  });
  it('gog: baseMoney.amount; ausente -> null', () => {
    const mk = (extra: object) => ({ products: [{ id: '1', title: 'X', price: { finalMoney: { amount: '5.00', currency: 'EUR' }, ...extra } }] });
    expect(parseGog(mk({ baseMoney: { amount: '20.00', currency: 'EUR' } }))[0].regularPrice).toBe(20);
    expect(parseGog(mk({}))[0].regularPrice).toBeNull();
  });
  it('epic: originalPrice / 10**decimals; ausente -> null', () => {
    const mk = (tp: object) => ({ data: { Catalog: { searchStore: { elements: [{ id: 'e', title: 'T', price: { totalPrice: { discountPrice: 500, currencyCode: 'EUR', currencyInfo: { decimals: 2 }, ...tp } } }] } } } });
    expect(parseEpic(mk({ originalPrice: 2000 }))[0].regularPrice).toBe(20);
    expect(parseEpic(mk({}))[0].regularPrice).toBeNull();
  });
  it('xbox: regular = MSRP; ausente -> null', () => {
    const mk = (price: object) => ({ Products: [{ ProductId: 'A', LocalizedProperties: [{ ProductTitle: 'H' }], DisplaySkuAvailabilities: [{ Availabilities: [{ OrderManagementData: { Price: price } }] }] }] });
    const [o] = parseXboxProducts(mk({ ListPrice: 29.99, MSRP: 59.99, CurrencyCode: 'EUR' }));
    expect(o.price).toBe(29.99);
    expect(o.regularPrice).toBe(59.99);
    expect(parseXboxProducts(mk({ ListPrice: 10, CurrencyCode: 'EUR' }))[0].regularPrice).toBeNull();
  });
});

describe('parsePlayStation', () => {
  const prod = (over: Record<string, unknown>) => ({
    __typename: 'Product', id: 'EP0700-X', name: 'ELDEN RING', storeDisplayClassification: 'FULL_GAME',
    price: { basePrice: '59,99 €', discountedPrice: '39,99 €', isFree: false },
    media: [{ role: 'MASTER', type: 'IMAGE', url: 'https://image.api.playstation.com/m.png' }, { role: 'GAMEHUB_COVER_ART', type: 'IMAGE', url: 'https://image.api.playstation.com/c.png' }],
    ...over,
  });
  const wrap = (results: unknown[]) => ({ data: { universalSearch: { results } } });

  it('convierte juegos con precio, normal tachado, portada y enlace', () => {
    const [o] = parsePlayStation(wrap([prod({})]), 'ES', 'T');
    expect(o).toMatchObject({ store: 'playstation', price: 39.99, regularPrice: 59.99, currency: 'EUR', imageUrl: 'https://image.api.playstation.com/c.png', url: 'https://store.playstation.com/es-es/product/EP0700-X' });
  });
  it('descarta DLC y conceptos; sin descuento -> regular null', () => {
    const offers = parsePlayStation(wrap([
      prod({ id: 'a', storeDisplayClassification: 'MAP' }),
      { __typename: 'Concept', id: '1' },
      prod({ id: 'b', price: { basePrice: '49,99 €', discountedPrice: '49,99 €' } }),
    ]));
    expect(offers.map((x) => x.storeGameId)).toEqual(['b']);
    expect(offers[0].regularPrice).toBeNull();
  });
  it('gratis -> precio null; precio con miles', () => {
    expect(parsePlayStation(wrap([prod({ price: { basePrice: 'Gratis', discountedPrice: 'Gratis', isFree: true } })]))[0].price).toBeNull();
    expect(parsePsPrice('1.299,00 €')).toBe(1299);
    expect(parsePsPrice('$69.99')).toBe(69.99);
  });
  it('forma inválida (consulta no encontrada) lanza parse', () => {
    expect(() => parsePlayStation({ errors: [{ message: 'PersistedQueryNotFound' }] })).toThrow(StoreError);
  });
});
