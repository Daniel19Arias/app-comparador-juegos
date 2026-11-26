import { describe, it, expect } from 'vitest';
import { parseHistory, bestOverTime, historyStats, historyCurrency, historyVerdict, isHistoricLow, historicLowKeys } from '../priceHistory';

const row = (store: string, price: unknown, day: number, currency = 'EUR') => ({
  store, price, currency, valid_from: new Date(Date.UTC(2026, 0, day)).toISOString(),
});

describe('parseHistory', () => {
  it('valida, convierte numeric-string y ordena', () => {
    const out = parseHistory([row('gog', '10.5', 3), row('steam', 20, 1), row('nope', 1, 1), row('gog', null, 2), { x: 1 }, null]);
    expect(out.map((p) => [p.store, p.price])).toEqual([['steam', 20], ['gog', 10.5]]);
  });
  it('no lista -> []', () => expect(parseHistory({})).toEqual([]));
});

describe('bestOverTime', () => {
  it('toma el mínimo de los últimos precios por tienda y omite repetidos', () => {
    const pts = parseHistory([row('steam', 30, 1), row('gog', 25, 2), row('steam', 20, 3), row('gog', 26, 4), row('epic', 40, 5)]);
    expect(bestOverTime(pts, 'EUR').map((p) => p.price)).toEqual([30, 25, 20]);
  });
  it('ignora otras monedas', () => {
    const pts = parseHistory([row('steam', 30, 1), row('gog', 5, 2, 'USD')]);
    expect(bestOverTime(pts, 'EUR')).toHaveLength(1);
  });
});

describe('historyStats', () => {
  it('null con menos de 2 puntos', () => expect(historyStats([{ at: 1, price: 5 }])).toBeNull());
  it('calcula mínimo, máximo y actual', () => {
    const s = historyStats([{ at: 1, price: 30 }, { at: 2, price: 10 }, { at: 3, price: 20 }])!;
    expect(s).toEqual({ current: 20, lowest: 10, lowestAt: 2, highest: 30 });
    expect(historyVerdict(s)).toBe('above-low');
    expect(historyVerdict({ ...s, current: 10 })).toBe('at-low');
  });
});

describe('historyCurrency', () => {
  it('elige la más frecuente', () => {
    expect(historyCurrency(parseHistory([row('a', 1, 1), row('steam', 1, 2), row('steam', 2, 3, 'USD')]))).toBe('EUR');
  });
});

describe('isHistoricLow', () => {
  const st = { current: 20, lowest: 10, lowestAt: 2, highest: 30 };
  it('igual o por debajo del mínimo, misma moneda', () => {
    expect(isHistoricLow(st, 10, 'EUR', 'EUR')).toBe(true);
    expect(isHistoricLow(st, 9.5, 'EUR', 'EUR')).toBe(true);
  });
  it('no si está por encima, cambia la moneda, no hay precio o no hay historia', () => {
    expect(isHistoricLow(st, 10.01, 'EUR', 'EUR')).toBe(false);
    expect(isHistoricLow(st, 5, 'USD', 'EUR')).toBe(false);
    expect(isHistoricLow(st, null, 'EUR', 'EUR')).toBe(false);
    expect(isHistoricLow(null, 5, 'EUR', 'EUR')).toBe(false);
  });
});

describe('historicLowKeys', () => {
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const pts = parseHistory([
    { ...row('gog', 20, 1), game_title: 'Cuphead' }, { ...row('gog', 14, 2), game_title: 'Cuphead' },
    { ...row('gog', 10, 1), game_title: 'Hades' }, { ...row('gog', 20, 2), game_title: 'Hades' },
    { ...row('steam', 5, 1), game_title: 'Solo' }, { ...row('steam', 5, 2), game_title: 'Solo' },
  ]);
  it('marca solo los que igualan el mínimo con historia real', () => {
    const games = [
      { key: 'cuphead', price: 14, currency: 'EUR' },
      { key: 'hades', price: 20, currency: 'EUR' },
      { key: 'solo', price: 5, currency: 'EUR' },
      { key: 'otro', price: 1, currency: 'EUR' },
    ];
    expect([...historicLowKeys(games, pts, norm)]).toEqual(['cuphead']);
  });
});
