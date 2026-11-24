import { describe, expect, it } from 'vitest';
import { StoreError } from '../errors';
import { parseGog, gogCurrency } from '../gog';
import { parseXboxIds, parseXboxProducts } from '../xbox';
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
