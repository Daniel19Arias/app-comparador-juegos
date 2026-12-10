import { describe, expect, it } from 'vitest';
import { ageText, MAX_LAST_PRICES, parseLastPrices, withLastPrice } from '../lastPrices';

const p = (at: number) => ({ price: 10, currency: 'EUR', store: 'steam', saving: null, at });

describe('lastPrices', () => {
  it('parsea y descarta basura', () => {
    expect(parseLastPrices(null)).toEqual({});
    expect(parseLastPrices('{x')).toEqual({});
    expect(parseLastPrices(JSON.stringify({ a: p(1), b: { price: 'x' } }))).toEqual({ a: p(1) });
  });
  it('limita a los más recientes', () => {
    let all = {};
    for (let i = 0; i < MAX_LAST_PRICES + 5; i++) all = withLastPrice(all, `k${i}`, p(i));
    expect(Object.keys(all)).toHaveLength(MAX_LAST_PRICES);
    expect(all).not.toHaveProperty('k0');
  });
  it('antigüedad', () => {
    expect(ageText(0, 60_000)).toBe('hace un momento');
    expect(ageText(0, 3 * 3600_000)).toBe('hace 3 h');
    expect(ageText(0, 5 * 86400_000)).toBe('hace 5 d');
  });
});
