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

import { withLastPrice as wlp, changeText as ct } from '../lastPrices';
describe('cambio de precio', () => {
  const base = { currency: 'EUR', store: 'steam', saving: null };
  it('recuerda el anterior al cambiar y lo conserva si no cambia', () => {
    const a = wlp({}, 'k', { ...base, price: 20, at: 1 });
    const b = wlp(a, 'k', { ...base, price: 15, at: 2 });
    expect(b.k.prev).toBe(20);
    expect(wlp(b, 'k', { ...base, price: 15, at: 3 }).k.prev).toBe(20);
  });
  it('texto bajó/subió', () => {
    const f = (n: number) => `${n} €`;
    expect(ct({ price: 15, currency: 'EUR', prev: 20 }, f)).toBe('bajó 5 €');
    expect(ct({ price: 25, currency: 'EUR', prev: 20 }, f)).toBe('subió 5 €');
    expect(ct({ price: 15, currency: 'EUR' }, f)).toBeNull();
  });
});

import { dropsSummary } from '../lastPrices';
describe('dropsSummary', () => {
  it('cuenta solo las bajadas', () => {
    expect(dropsSummary([{ price: 5, currency: 'EUR', prev: 10 }, { price: 9, currency: 'EUR', prev: 5 }, { price: 3, currency: 'EUR' }]).count).toBe(1);
    expect(dropsSummary([{ price: 5, currency: 'EUR', prev: 10 }]).text).toBe('Ha bajado 1 de tus juegos');
    expect(dropsSummary([]).text).toBeNull();
  });
});
