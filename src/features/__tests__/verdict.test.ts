import { describe, expect, it } from 'vitest';
import { buyVerdict } from '../verdict';

const stats = { current: 12, lowest: 10, lowestAt: 0, highest: 30 };
const base = { currency: 'EUR', regularPrice: null, stats: null, historyCurrency: null, drops: null };

describe('buyVerdict', () => {
  it('sin precio no hay veredicto', () => {
    expect(buyVerdict({ ...base, price: null })).toBeNull();
  });
  it('en su mínimo: buen momento', () => {
    const v = buyVerdict({ ...base, price: 10, stats, historyCurrency: 'EUR' });
    expect(v?.tone).toBe('buy');
    expect(v?.title).toBe('Buen momento para comprar');
  });
  it('hasta un 10 % sobre el mínimo: muy buen precio', () => {
    const v = buyVerdict({ ...base, price: 10.9, stats, historyCurrency: 'EUR' });
    expect(v?.title).toBe('Muy buen precio');
    expect(v?.text).toContain('9 %');
  });
  it('muy por encima del mínimo: esperar, con las bajadas', () => {
    const v = buyVerdict({ ...base, price: 20, stats, historyCurrency: 'EUR', drops: 3 });
    expect(v?.tone).toBe('wait');
    expect(v?.text).toContain('50 % menos');
    expect(v?.text).toContain('3 veces');
  });
  it('un historial en otra moneda no se usa', () => {
    const v = buyVerdict({ ...base, price: 20, stats, historyCurrency: 'USD', regularPrice: 40 });
    expect(v?.title).toBe('Gran rebaja');
  });
  it('sin historial: por descuento', () => {
    expect(buyVerdict({ ...base, price: 30, regularPrice: 40 })?.title).toBe('Rebaja interesante');
    expect(buyVerdict({ ...base, price: 39, regularPrice: 40 })?.tone).toBe('unknown');
  });
});
