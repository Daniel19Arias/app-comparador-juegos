import { describe, it, expect } from 'vitest';
import { parseOwned, toggleOwned } from '../owned';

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
