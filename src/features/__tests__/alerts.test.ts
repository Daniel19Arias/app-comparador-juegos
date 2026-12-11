import { describe, it, expect } from 'vitest';
import { parseAlerts, parseTarget, upsertAlert, removeAlert, findHits, parsePct, ruleText, type PriceAlert } from '../alerts';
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

describe('reglas de aviso', () => {
  const withRegular = (price: number, regular: number | null) =>
    ({ key: 'g', title: 'g', offers: [], mixedCurrency: false,
      best: { store: 'gog', gameTitle: 'g', storeGameId: '1', price, regularPrice: regular, currency: 'EUR', url: 'https://x.test', fetchedAt: '' } }) as unknown as GameResult;
  const low: PriceAlert = { key: 'g', title: 'g', target: 20, currency: 'EUR', kind: 'low' };
  const disc = (pct: number): PriceAlert => ({ key: 'g', title: 'g', target: 20, currency: 'EUR', kind: 'discount', pct });

  it('mínimo histórico: solo si la clave está en lows', () => {
    const games = new Map([['g', game(10)]]);
    expect(findHits([low], games, new Set(['g']))).toHaveLength(1);
    expect(findHits([low], games, new Set())).toHaveLength(0);
  });
  it('descuento: compara con el precio normal y exige que exista', () => {
    expect(findHits([disc(30)], new Map([['g', withRegular(7, 10)]]))).toHaveLength(1); // 30 %
    expect(findHits([disc(30)], new Map([['g', withRegular(8, 10)]]))).toHaveLength(0); // 20 %
    expect(findHits([disc(30)], new Map([['g', withRegular(7, null)]]))).toHaveLength(0);
  });
  it('parseAlerts conserva la regla y descarta descuentos inválidos; los antiguos siguen siendo de precio', () => {
    const raw = JSON.stringify([low, disc(30), { ...disc(2), key: 'x' }, a('old')]);
    const out = parseAlerts(raw);
    expect(out.map((x) => [x.key, x.kind, x.pct])).toEqual([['g', 'low', undefined], ['old', undefined, undefined]]);
  });
  it('parsePct y ruleText', () => {
    expect(parsePct('30 %')).toBe(30);
    expect(parsePct('4')).toBeNull();
    expect(parsePct('96')).toBeNull();
    expect(ruleText(low, () => '')).toBe('mínimo histórico');
    expect(ruleText(disc(25), () => '')).toBe('25 % de descuento o más');
  });
});

import { suggestTargets as st } from '../alerts';
import { it as it2, expect as expect2 } from 'vitest';
it2('suggestTargets da dos objetivos por debajo del precio', () => {
  expect2(st(20)).toEqual([16, 13]);
  expect2(st(0.6)).toEqual([0.5]);
});
