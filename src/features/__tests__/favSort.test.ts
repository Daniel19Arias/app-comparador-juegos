import { describe, expect, it } from 'vitest';
import { sortFavorites } from '../favSort';

const f = (key: string, title = key) => ({ key, title });
const items = [f('a', 'Zelda'), f('b', 'Alan'), f('c', 'Mario')];
const info = (k: string) => ({ a: { price: 30, saving: 10 }, b: { price: 5, saving: 50 } } as Record<string, { price: number; saving: number | null }>)[k];
describe('sortFavorites', () => {
  it('descuento y precio, sin dato al final', () => {
    expect(sortFavorites(items, 'saving', info).map((x) => x.key)).toEqual(['b', 'a', 'c']);
    expect(sortFavorites(items, 'price', info).map((x) => x.key)).toEqual(['b', 'a', 'c']);
  });
  it('A-Z y añadidos', () => {
    expect(sortFavorites(items, 'name', info).map((x) => x.key)).toEqual(['b', 'c', 'a']);
    expect(sortFavorites(items, 'added', info)).toBe(items);
  });
});
