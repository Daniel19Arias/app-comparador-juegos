import { describe, expect, it, vi, afterEach } from 'vitest';
import { StoreError } from '../errors';
import { nintendo, parseNintendo } from '../nintendo';
import { groupOffers } from '../../services/grouping';
import type { Offer } from '../types';
// Respuesta REAL del buscador (dic 2026), recortada a 4 documentos.
import fixture from './nintendo.fixture.json';

describe('parseNintendo', () => {
  const offers = parseNintendo(fixture, '2026-12-11T00:00:00.000Z');

  it('parsea juegos con precio y salta los que no lo tienen (-1) o valen 0 (paquete de mejora)', () => {
    expect(offers.map((o) => o.gameTitle)).toEqual(['Hades', 'Fate/hollow ataraxia REMASTERED']);
  });
  it('sin descuento: precio = precio normal', () => {
    expect(offers[0]).toMatchObject({
      store: 'nintendo', storeGameId: '70010000033132', price: 24.99, regularPrice: 24.99, currency: 'EUR',
      url: 'https://www.nintendo.com/es-es/Juegos/Programas-descargables-Nintendo-Switch/Hades-1821819.html',
    });
    expect(offers[0].imageUrl).toMatch(/^https:\/\/www\.nintendo\.com\/.*SQ_NSwitchDS_Hades/);
  });
  it('con descuento: precio actual y precio normal', () => {
    expect(offers[1]).toMatchObject({ price: 17.39, regularPrice: 28.99 });
  });
  it('documentos raros se saltan sin perder el resto', () => {
    const ok = fixture.response.docs[0];
    const out = parseNintendo({ response: { docs: [null, { title: '' }, { ...ok, url: 'https://x' }, { ...ok, price_lowest_f: '9' }, ok] } });
    expect(out).toHaveLength(1);
  });
  it('salta descuentos inverosímiles (>80 %), pero no los legítimos', () => {
    const ok = fixture.response.docs[0];
    const mk = (price: number, regular: number) => ({ ...ok, price_lowest_f: price, price_regular_f: regular });
    const out = parseNintendo({ response: { docs: [mk(5.99, 69.99), mk(17.99, 69.99), mk(14, 69.99)] } });
    expect(out.map((o) => o.price)).toEqual([17.99, 14]);
  });
  it('forma inválida -> StoreError parse; vacío legítimo -> []', () => {
    expect(() => parseNintendo({})).toThrow(StoreError);
    expect(() => parseNintendo({ response: {} })).toThrow(StoreError);
    expect(parseNintendo({ response: { docs: [] } })).toEqual([]);
  });
  it('se une con otras tiendas por título normalizado', () => {
    const steam: Offer = { store: 'steam', gameTitle: 'Hades', storeGameId: '1145360', price: 17.49, currency: 'EUR', url: 'https://s', fetchedAt: '' };
    const games = groupOffers([steam, offers[0]], 'hades');
    expect(games[0].offers.map((o) => o.store).sort()).toEqual(['nintendo', 'steam']);
  });
});

describe('nintendo.search', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('fuera de la zona euro no consulta nada', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect(await nintendo.search('hades', 'US')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('en ES consulta el buscador solo con juegos', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(fixture)));
    vi.stubGlobal('fetch', fetchMock);
    expect(await nintendo.search('hades', 'ES')).toHaveLength(2);
    const url = String((fetchMock.mock.calls[0] as unknown[])[0]);
    expect(url).toContain('searching.nintendo-europe.com/es/select?q=hades&fq=type%3AGAME');
  });
});
