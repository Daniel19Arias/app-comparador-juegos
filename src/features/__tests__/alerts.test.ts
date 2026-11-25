import { describe, it, expect } from 'vitest';
import { parseAlerts, parseTarget, upsertAlert, removeAlert, findHits, type PriceAlert } from '../alerts';
import type { GameResult } from '../../services/grouping';

const a = (key: string, target = 10, currency = 'EUR'): PriceAlert => ({ key, title: key, target, currency });
const game = (price: number | null, currency = 'EUR') =>
  ({ key: 'g', title: 'g', offers: [], mixedCurrency: false,
    best: price == null ? null : { store: 'gog', gameTitle: 'g', storeGameId: '1', price, regularPrice: null, currency, url: 'https://x.test', fetchedAt: '' } }) as unknown as GameResult;

describe('parseAlerts', () => {
  it('descarta entradas inválidas y duplicadas', () => {
    const raw = JSON.stringify([a('x'), a('x'), { key: 'y', title: 'y', target: -1, currency: 'EUR' }, { key: 'z', title: 'z', target: 5, currency: 'eur' }, null]);
    expect(parseAlerts(raw).map((x) => x.key)).toEqual(['x']);
  });
  it('JSON roto -> []', () => expect(parseAlerts('{')).toEqual([]));
});

describe('parseTarget', () => {
  it('acepta coma y punto', () => {
    expect(parseTarget('19,99')).toBe(19.99);
    expect(parseTarget(' 5 ')).toBe(5);
  });
  it('rechaza vacío, cero, negativo y texto', () => {
    for (const t of ['', '0', '-3', 'abc', '99999']) expect(parseTarget(t)).toBeNull();
  });
});

describe('upsert/remove', () => {
  it('sustituye la alerta del mismo juego', () => {
    const l = upsertAlert([a('x', 10)], a('x', 5));
    expect(l).toEqual([a('x', 5)]);
    expect(removeAlert(l, 'x')).toEqual([]);
  });
});

describe('findHits', () => {
  it('se cumple con precio <= objetivo en la misma moneda', () => {
    const g = new Map([['g', game(9.99)]]);
    expect(findHits([a('g', 10)], g)).toHaveLength(1);
    expect(findHits([a('g', 9.99)], g)).toHaveLength(1);
    expect(findHits([a('g', 9)], g)).toHaveLength(0);
  });
  it('no compara monedas distintas ni sin precio ni sin resultado', () => {
    expect(findHits([a('g', 10, 'USD')], new Map([['g', game(5)]]))).toHaveLength(0);
    expect(findHits([a('g', 10)], new Map([['g', game(null)]]))).toHaveLength(0);
    expect(findHits([a('g', 10)], new Map())).toHaveLength(0);
  });
});
