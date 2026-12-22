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
  it('en su mínimo con poco seguimiento: no aconseja comprar, dice cuánto llevamos mirando', () => {
    const v = buyVerdict({ ...base, price: 10, stats, historyCurrency: 'EUR', days: 6 });
    expect(v?.tone).toBe('ok');
    expect(v?.title).toBe('Su precio más bajo desde que lo seguimos');
    expect(v?.text).toContain('hace 6 días');
    expect(buyVerdict({ ...base, price: 10, stats, historyCurrency: 'EUR', days: 90 })?.tone).toBe('buy');
  });
  it('añade el dato extra si lo hay', () => {
    expect(buyVerdict({ ...base, price: 10, stats, historyCurrency: 'EUR', note: 'Las rebajas terminan el 4 ene 2027.' })?.text).toMatch(/4 ene 2027\.$/);
  });
  it('hasta un 10 % sobre el mínimo: cerca de su precio más bajo', () => {
    const v = buyVerdict({ ...base, price: 10.9, stats, historyCurrency: 'EUR' });
    expect(v?.title).toBe('Cerca de su precio más bajo');
    expect(v?.text).toMatch(/9\s%/);
  });
  it('muy por encima del mínimo: esperar, con las bajadas', () => {
    const v = buyVerdict({ ...base, price: 20, stats, historyCurrency: 'EUR', drops: 3 });
    expect(v?.tone).toBe('wait');
    expect(v?.text).toMatch(/50\s% menos/);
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
