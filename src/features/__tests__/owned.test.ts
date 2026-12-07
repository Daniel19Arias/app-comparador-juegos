import { describe, it, expect } from 'vitest';
import { addOwned, parseOwned, parseTitleList, toggleOwned } from '../owned';

describe('owned', () => {
  it('lee JSON dañado, descarta no-texto y duplicados', () => {
    expect(parseOwned('{')).toEqual([]);
    expect(parseOwned(null)).toEqual([]);
    expect(parseOwned('["a",3,"a","","b"]')).toEqual(['a', 'b']);
  });
  it('toggle añade al principio y quita', () => {
    expect(toggleOwned(['a'], 'b')).toEqual(['b', 'a']);
    expect(toggleOwned(['b', 'a'], 'b')).toEqual(['a']);
  });
});

describe('importación de biblioteca', () => {
  it('addOwned no duplica y cuenta las nuevas', () => {
    expect(addOwned(['a'], ['a', 'b', 'b', 'c'])).toEqual({ list: ['b', 'c', 'a'], added: 2 });
  });
  it('parseTitleList: líneas, comas y punto y coma, normalizado y sin duplicados', () => {
    expect(parseTitleList('Hades\n  Celeste ; hades,\n\n')).toEqual(['hades', 'celeste']);
    expect(parseTitleList('')).toEqual([]);
  });
});
