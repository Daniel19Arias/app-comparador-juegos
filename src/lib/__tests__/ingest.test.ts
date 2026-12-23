import { describe, expect, it } from 'vitest';
import { StoreError } from '../../stores/errors';
import type { Offer } from '../../stores/types';
import { buildGameRow, buildOfferRow, discountPct, mergeTracked, offerKey, parseTrackedGames, shouldInsertPricePoint, slugify, withRetry } from '../ingest';
import { evaluateStore, formatReport } from '../storeHealth';

const offer = (p: Partial<Offer> = {}): Offer => ({
  store: 'steam', gameTitle: 'Hades', storeGameId: '1145360', price: 12.49, regularPrice: 24.99,
  currency: 'EUR', url: 'https://x/1', fetchedAt: 'now', ...p,
});

describe('shouldInsertPricePoint', () => {
  it('sin valor previo -> inserta', () => expect(shouldInsertPricePoint(null, { price: 5, regular_price: 10 })).toBe(true));
  it('mismo precio y original -> no inserta', () =>
    expect(shouldInsertPricePoint({ price: 5, regular_price: 10 }, { price: 5, regular_price: 10 })).toBe(false));
  it('cambia el precio -> inserta', () =>
    expect(shouldInsertPricePoint({ price: 5, regular_price: 10 }, { price: 4, regular_price: 10 })).toBe(true));
  it('cambia solo el precio original -> inserta', () =>
    expect(shouldInsertPricePoint({ price: 5, regular_price: 10 }, { price: 5, regular_price: 12 })).toBe(true));
  it('null contra null es igual', () =>
    expect(shouldInsertPricePoint({ price: null, regular_price: null }, { price: null, regular_price: null })).toBe(false));
  it('de null a número -> inserta', () =>
    expect(shouldInsertPricePoint({ price: null, regular_price: null }, { price: 1, regular_price: null })).toBe(true));
});

describe('filas de upsert', () => {
  it('slug y fila de juego', () => {
    expect(slugify('The Witcher® 3: Wild Hunt')).toBe('the-witcher-3-wild-hunt');
    expect(buildGameRow('Hades')).toEqual({ title: 'Hades', slug: 'hades' });
  });
  it('descuento', () => {
    expect(discountPct(12.49, 24.99)).toBe(50);
    expect(discountPct(10, 10)).toBe(0);
    expect(discountPct(10, null)).toBeNull();
    expect(discountPct(null, 10)).toBeNull();
    expect(discountPct(5, 0)).toBeNull();
  });
  it('fila de oferta con todos los campos', () => {
    const row = buildOfferRow(offer({ imageUrl: 'https://img' }), 'gid', 'ES', '2026-01-01T00:00:00Z');
    expect(row).toEqual({
      game_id: 'gid', store_id: 'steam', store_game_id: '1145360', country: 'ES', currency: 'EUR',
      price: 12.49, regular_price: 24.99, discount_pct: 50, url: 'https://x/1', image_url: 'https://img',
      last_seen_at: '2026-01-01T00:00:00Z',
    });
    expect(offerKey(row)).toBe('steam|1145360|ES');
  });
  it('sin regularPrice ni imagen -> null', () => {
    const row = buildOfferRow(offer({ regularPrice: undefined }), 'gid', 'ES', 'n');
    expect(row).toMatchObject({ regular_price: null, discount_pct: null, image_url: null });
  });
});

describe('parseTrackedGames', () => {
  it('limpia espacios, vacíos y duplicados', () => {
    expect(parseTrackedGames({ _nota: 'x', games: [' Hades ', 'hades', '', 'Celeste'] })).toEqual(['Hades', 'Celeste']);
  });
  it('rechaza formas inválidas', () => {
    expect(() => parseTrackedGames({})).toThrow();
    expect(() => parseTrackedGames({ games: [1] })).toThrow();
    expect(() => parseTrackedGames(null)).toThrow();
  });
});

describe('withRetry', () => {
  it('reintenta y acaba bien', async () => {
    let n = 0;
    const waits: number[] = [];
    const v = await withRetry(async () => { if (++n < 3) throw new Error('x'); return 'ok'; }, { sleep: async (ms) => { waits.push(ms); } });
    expect(v).toBe('ok');
    expect(waits).toEqual([2000, 4000]);
  });
  it('agota intentos y no reintenta si shouldRetry es false', async () => {
    let n = 0;
    await expect(withRetry(async () => { n++; throw new Error('boom'); }, { sleep: async () => {} })).rejects.toThrow('boom');
    expect(n).toBe(3);
    n = 0;
    await expect(withRetry(async () => { n++; throw new Error('p'); }, { shouldRetry: () => false, sleep: async () => {} })).rejects.toThrow('p');
    expect(n).toBe(1);
  });
});

describe('check-stores (evaluateStore)', () => {
  const ok = (q: string) => ({ query: q, offers: [offer()] });
  it('todo bien -> ok', () => expect(evaluateStore('steam', [ok('a'), ok('b')]).ok).toBe(true));
  it('una consulta sin ofertas pero otra con precio -> ok', () =>
    expect(evaluateStore('steam', [{ query: 'a', offers: [] }, ok('b')]).ok).toBe(true));
  it('StoreError parse en alguna consulta -> fallo', () => {
    const r = evaluateStore('gog', [ok('a'), { query: 'b', error: new StoreError('parse', 'gog') }]);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('parse');
  });
  it('StoreError http -> fallo', () =>
    expect(evaluateStore('epic', [ok('a'), { query: 'b', error: new StoreError('http', 'epic', 'epic: HTTP 403') }]).ok).toBe(false));
  it('error de red aislado -> ok', () =>
    expect(evaluateStore('epic', [ok('a'), { query: 'b', error: new StoreError('network', 'epic') }]).ok).toBe(true));
  it('0 ofertas con precio en todas -> fallo (también si solo hay ofertas sin precio)', () => {
    expect(evaluateStore('xbox', [{ query: 'a', offers: [] }, { query: 'b', offers: [] }]).ok).toBe(false);
    expect(evaluateStore('xbox', [{ query: 'a', offers: [offer({ price: null })] }]).ok).toBe(false);
  });
  it('el informe lista la tienda fallida', () => {
    const r = [evaluateStore('steam', [ok('a')]), evaluateStore('gog', [{ query: 'a', offers: [] }])];
    const txt = formatReport(r, ['a']);
    expect(txt).toContain('FALLO');
    expect(txt).toContain('gog: 0 ofertas');
  });
});

describe('mergeTracked', () => {
  it('la lista fija va primero y se suman los pedidos sin duplicar (ignora mayúsculas y signos)', () => {
    expect(mergeTracked(['Hades', 'Elden Ring'], ['hades!', 'Celeste', 'ELDEN RING', 'Hollow Knight'], 10)).toEqual([
      'Hades', 'Elden Ring', 'Celeste', 'Hollow Knight',
    ]);
  });
  it('respeta el máximo de pedidos y descarta vacíos', () => {
    expect(mergeTracked(['A'], ['B', '  ', 'C', 'D'], 2)).toEqual(['A', 'B', 'C']);
  });
  it('sin pedidos devuelve la lista fija', () => {
    expect(mergeTracked(['A', 'B'], [], 5)).toEqual(['A', 'B']);
  });
});

import { parseShard, runPool, selectShard, topTitles } from '../ingest';
describe('ahorro de minutos', () => {
  it('parseShard', () => {
    expect(parseShard('2/4')).toEqual({ index: 2, total: 4 });
    expect(parseShard('5/4')).toBeNull();
    expect(parseShard('x')).toBeNull();
    expect(parseShard(undefined)).toBeNull();
  });
  it('selectShard reparte sin solapes ni huecos', () => {
    const items = Array.from({ length: 10 }, (_, i) => i);
    const parts = [1, 2, 3].map((index) => selectShard(items, { index, total: 3 }));
    expect(parts.flat().sort((a, b) => a - b)).toEqual(items);
    expect(selectShard(items, null)).toBe(items);
  });
  it('topTitles: pedidos primero, sin repetir', () => {
    expect(topTitles(['Hades', 'Celeste', 'Doom'], ['Celeste', 'Nuevo'], 3)).toEqual(['Celeste', 'Nuevo', 'Hades']);
  });
  it('runPool respeta la concurrencia y procesa todo', async () => {
    let active = 0; let peak = 0; const done: number[] = [];
    await runPool([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      active++; peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 5));
      active--; done.push(n);
    });
    expect(done.sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(peak).toBeLessThanOrEqual(3);
  });
});

import { parseSteamKind, steamAppId } from '../ingest';
describe('tipo de cada título según Steam', () => {
  it('juego, complemento o desconocido', () => {
    const kind = (type?: unknown) => parseSteamKind({ 10: { success: true, data: { type } } }, '10');
    expect([kind('game'), kind('dlc'), kind('music'), kind('demo'), kind(undefined), kind('')]).toEqual(['game', 'extra', 'extra', 'extra', null, null]);
    expect(parseSteamKind({ 10: { success: false } }, '10')).toBeNull();
    expect(parseSteamKind(null, '10')).toBeNull();
    expect(parseSteamKind({ 10: null }, '10')).toBeNull();
  });
  it('solo las fichas de Steam: ni paquetes ni otras tiendas', () => {
    expect(steamAppId({ store: 'steam', storeGameId: '1959430' })).toBe('1959430');
    expect(steamAppId({ store: 'steam', storeGameId: 'sub:65812' })).toBeNull();
    expect(steamAppId({ store: 'gog', storeGameId: '123' })).toBeNull();
  });
});
