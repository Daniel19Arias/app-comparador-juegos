import type { Favorite } from './favorites';

export type FavSort = 'added' | 'saving' | 'price' | 'name';
export const FAV_SORTS: Array<[FavSort, string]> = [['added', 'Añadidos'], ['saving', 'Mayor descuento'], ['price', 'Más baratos'], ['name', 'A-Z']];

/** Ordena favoritos sin mutar. Los que no tienen dato (descuento/precio) van al final y conservan su orden. */
export function sortFavorites(items: Favorite[], sort: FavSort, info: (key: string) => { price: number; saving: number | null } | undefined): Favorite[] {
  if (sort === 'added') return items;
  const idx = new Map(items.map((f, i) => [f.key, i]));
  const cmp = (a: Favorite, b: Favorite): number => {
    if (sort === 'name') return a.title.localeCompare(b.title, 'es', { sensitivity: 'base' });
    const ia = info(a.key);
    const ib = info(b.key);
    const va = sort === 'saving' ? ia?.saving ?? null : ia?.price ?? null;
    const vb = sort === 'saving' ? ib?.saving ?? null : ib?.price ?? null;
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    return sort === 'saving' ? vb - va : va - vb;
  };
  return [...items].sort((a, b) => cmp(a, b) || (idx.get(a.key) ?? 0) - (idx.get(b.key) ?? 0));
}

export const FAV_SORT_KEY = 'favsort.v1';
export function parseFavSort(raw: string | null): FavSort {
  return FAV_SORTS.some(([id]) => id === raw) ? (raw as FavSort) : 'added';
}
