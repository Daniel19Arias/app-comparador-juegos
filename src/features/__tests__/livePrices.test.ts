import { describe, expect, it } from 'vitest';
import { bestOverTime, historyStats, withLivePrices, type HistoryPoint } from '../priceHistory';

const h = (price: number, at: number, store: HistoryPoint['store'] = 'steam'): HistoryPoint => ({ store, price, currency: 'EUR', at });

describe('withLivePrices', () => {
  const past = [h(60, 1000), h(30, 2000)];
  it('el precio de hoy entra en la serie y en el mínimo', () => {
    const series = bestOverTime(withLivePrices(past, [{ store: 'steam', price: 24, currency: 'EUR' }], 5000), 'EUR');
    expect(series.at(-1)).toEqual({ at: 5000, price: 24 });
    expect(historyStats(series)).toMatchObject({ lowest: 24, lowestAt: 5000 });
  });
  it('sin historial, otra moneda, Nintendo o sin precio: no añade nada', () => {
    expect(withLivePrices([], [{ store: 'steam', price: 1, currency: 'EUR' }], 5000)).toEqual([]);
    expect(withLivePrices(past, [{ store: 'steam', price: 1, currency: 'USD' }, { store: 'nintendo', price: 1, currency: 'EUR' }, { store: 'gog', price: null, currency: 'EUR' }], 5000)).toBe(past);
  });
});
