import { describe, expect, it } from 'vitest';
import {
  addFavorite, createMemoryStorage, createWebStorage, FAVORITES_KEY, isFavorite, loadFavorites,
  MAX_FAVORITES, parseFavorites, removeFavorite, saveFavorites, snapshotOf, toggleFavorite,
  type FavoritesStorage,
} from '../favorites';
import { COUNTRIES, DEFAULT_COUNTRY, loadCountry, saveCountry } from '../country';

const fav = (key: string, imageUrl?: string) => ({ key, title: key.toUpperCase(), ...(imageUrl ? { imageUrl } : {}) });
const broken: FavoritesStorage = {
  getItem: async () => { throw new Error('denegado'); },
  setItem: async () => { throw new Error('cuota'); },
};

describe('favoritos: lista', () => {
  it('añade al principio sin duplicar', () => {
    let l = addFavorite([], fav('a'));
    l = addFavorite(l, fav('b'));
    l = addFavorite(l, fav('a'));
    expect(l.map((f) => f.key)).toEqual(['b', 'a']);
  });
  it('quita y alterna', () => {
    const l = [fav('a'), fav('b')];
    expect(removeFavorite(l, 'a').map((f) => f.key)).toEqual(['b']);
    expect(removeFavorite(l, 'zz')).toBe(l);
    expect(isFavorite(toggleFavorite(l, fav('c')), 'c')).toBe(true);
    expect(isFavorite(toggleFavorite(l, fav('a')), 'a')).toBe(false);
  });
  it('limita el total', () => {
    let l: ReturnType<typeof addFavorite> = [];
    for (let i = 0; i < MAX_FAVORITES + 5; i++) l = addFavorite(l, fav(`k${i}`));
    expect(l).toHaveLength(MAX_FAVORITES);
  });
});

describe('favoritos: snapshot', () => {
  it('guarda solo key, title e imageUrl', () => {
    const snap = snapshotOf({ key: 'hades', title: 'Hades', imageUrl: 'https://x/y.jpg', offers: [1], best: null } as never);
    expect(snap).toEqual({ key: 'hades', title: 'Hades', imageUrl: 'https://x/y.jpg' });
    expect(snapshotOf({ key: 'k', title: 'K' })).toEqual({ key: 'k', title: 'K' });
  });
});

describe('favoritos: persistencia', () => {
  it('guarda y recupera', async () => {
    const st = createMemoryStorage();
    expect(await saveFavorites(st, [fav('a', 'https://i')])).toBe(true);
    expect(await loadFavorites(st)).toEqual([fav('a', 'https://i')]);
  });
  it('fallo al guardar o leer no rompe', async () => {
    expect(await saveFavorites(broken, [fav('a')])).toBe(false);
    expect(await loadFavorites(broken)).toEqual([]);
  });
  it('JSON corrupto o entradas inválidas se descartan', async () => {
    expect(parseFavorites('{no json')).toEqual([]);
    expect(parseFavorites('{"a":1}')).toEqual([]);
    expect(parseFavorites(JSON.stringify([fav('a'), { key: 3 }, null, fav('a'), { key: '', title: 'x' }]))).toEqual([fav('a')]);
  });
  it('web: sin localStorage disponible', async () => {
    const st = createWebStorage(() => undefined);
    expect(await st.getItem(FAVORITES_KEY)).toBeNull();
    expect(await saveFavorites(st, [fav('a')])).toBe(false);
  });
  it('web: usa el almacén que le dan y propaga errores de escritura', async () => {
    const data = new Map<string, string>();
    const ok = createWebStorage(() => ({ getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) }));
    await saveFavorites(ok, [fav('a')]);
    expect(await loadFavorites(ok)).toEqual([fav('a')]);
    const full = createWebStorage(() => ({ getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } }));
    expect(await saveFavorites(full, [fav('a')])).toBe(false);
  });
});

describe('país', () => {
  it('por defecto ES y cada país trae su moneda', async () => {
    expect(await loadCountry(createMemoryStorage())).toBe(DEFAULT_COUNTRY);
    expect(COUNTRIES.map((c) => `${c.code}:${c.currency}`)).toEqual(['ES:EUR', 'US:USD', 'GB:GBP', 'MX:MXN']);
  });
  it('persiste y valida', async () => {
    const st = createMemoryStorage();
    await saveCountry(st, 'MX');
    expect(await loadCountry(st)).toBe('MX');
    await st.setItem('country.v1', 'XX');
    expect(await loadCountry(st)).toBe('ES');
  });
  it('almacenamiento roto no rompe', async () => {
    expect(await loadCountry(broken)).toBe('ES');
    expect(await saveCountry(broken, 'US')).toBe(false);
  });
});
