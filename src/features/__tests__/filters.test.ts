import { describe, expect, it } from 'vitest';
import { applyFilters, availableStores, DEFAULT_FILTERS, restrictToStores, discountPercent, toggleStore } from '../filters';
import { groupOffers } from '../../services/grouping';
import type { Offer, StoreId } from '../../stores/types';

const offer = (store: StoreId, gameTitle: string, price: number | null, currency = 'EUR'): Offer => ({
  store, gameTitle, storeGameId: `${store}-${gameTitle}`, price, currency,
  url: 'https://example.com', fetchedAt: '2025-01-01T00:00:00.000Z',
});

const games = groupOffers(
  [
    offer('steam', 'Alpha', 60), offer('epic', 'Alpha', 30), offer('gog', 'Alpha', 45),
    offer('steam', 'Beta', 10), offer('gog', 'Beta', 9.5),
    offer('steam', 'Gamma', 20), offer('xbox', 'Gamma', 10),
    offer('steam', 'Gamma Soundtrack', 5),
    offer('epic', 'Delta', null),
  ],
  'zzz', // sin coincidencias: el orden de entrada queda por orden de aparición
);
const titles = (gs: { title: string }[]) => gs.map((g) => g.title);

describe('availableStores', () => {
  it('lista solo tiendas presentes', () => {
    expect(availableStores(games).sort()).toEqual(['epic', 'gog', 'steam', 'xbox']);
  });
});

describe('applyFilters: orden', () => {
  it('relevancia conserva el orden de entrada', () => {
    expect(titles(applyFilters(games, DEFAULT_FILTERS))).toEqual(titles(games));
  });
  it('precio más bajo: por mejor precio, sin precio al final', () => {
    const out = titles(applyFilters(games, { ...DEFAULT_FILTERS, sort: 'price' }));
    expect(out[0]).toBe('Gamma Soundtrack');
    expect(out[out.length - 1]).toBe('Delta');
    expect(out.indexOf('Beta')).toBeLessThan(out.indexOf('Alpha'));
  });
  it('mayor descuento: manda la rebaja de la propia tienda, no la diferencia entre tiendas', () => {
    const withRegular = groupOffers([
      { ...offer('steam', 'Alpha', 30), regularPrice: 60 }, offer('gog', 'Alpha', 90),
      { ...offer('steam', 'Beta', 10), regularPrice: 40 },
      offer('steam', 'Gamma', 10), offer('xbox', 'Gamma', 100),
    ], 'zzz');
    expect(titles(applyFilters(withRegular, { ...DEFAULT_FILTERS, sort: 'savings' })).slice(0, 2)).toEqual(['Beta', 'Alpha']);
    const out = titles(applyFilters(games, { ...DEFAULT_FILTERS, sort: 'savings' })); // sin precio normal: orden de entrada
    expect(out.slice(0, 3)).toEqual(titles(games).slice(0, 3));
  });
  it('no modifica el array de entrada', () => {
    const copy = [...games];
    applyFilters(games, { ...DEFAULT_FILTERS, sort: 'price' });
    expect(games).toEqual(copy);
  });
});

describe('applyFilters: tiendas', () => {
  it('conserva solo ofertas de las tiendas elegidas y quita juegos sin ofertas', () => {
    const out = applyFilters(games, { ...DEFAULT_FILTERS, stores: ['gog'] });
    expect(titles(out).sort()).toEqual(['Alpha', 'Beta']);
    expect(out.every((g) => g.offers.every((o) => o.store === 'gog'))).toBe(true);
  });
  it('recalcula best solo con lo visible', () => {
    const alpha = restrictToStores(games.find((g) => g.title === 'Alpha')!, ['steam', 'gog'])!;
    expect(alpha.best?.store).toBe('gog');
    expect(alpha.best?.price).toBe(45);
  });
  it('recalcula el ahorro con lo visible (una sola oferta = sin ahorro)', () => {
    const alpha = restrictToStores(games.find((g) => g.title === 'Alpha')!, ['epic'])!;
    expect(alpha.best?.price).toBe(30);
    expect(discountPercent(alpha)).toBeNull();
  });
  it('recalcula mixedCurrency', () => {
    const mixed = groupOffers([offer('steam', 'M', 10), offer('epic', 'M', 12), offer('gog', 'M', 9, 'USD')], 'm')[0];
    expect(mixed.mixedCurrency).toBe(true);
    expect(restrictToStores(mixed, ['steam', 'epic'])!.mixedCurrency).toBe(false);
    const onlyUsd = restrictToStores(mixed, ['gog'])!;
    expect(onlyUsd.best?.currency).toBe('USD');
  });
  it('sin tiendas seleccionadas no filtra', () => {
    expect(applyFilters(games, DEFAULT_FILTERS)).toHaveLength(games.length);
  });
  it('toggleStore añade y quita', () => {
    expect(toggleStore([], 'steam')).toEqual(['steam']);
    expect(toggleStore(['steam', 'gog'], 'steam')).toEqual(['gog']);
  });
});

describe('applyFilters: extras', () => {
  it('oculta bandas sonoras y DLC', () => {
    const out = applyFilters(games, { ...DEFAULT_FILTERS, hideExtras: true, platform: 'all' });
    expect(titles(out)).not.toContain('Gamma Soundtrack');
    expect(out).toHaveLength(games.length - 1);
  });
  it('se combina con tienda y orden', () => {
    const out = applyFilters(games, { sort: 'price', stores: ['steam'], hideExtras: true, platform: 'all' });
    expect(titles(out)).toEqual(['Beta', 'Gamma', 'Alpha']);
  });
  it('plataforma consola: solo juegos con oferta en Xbox/PlayStation y solo esas ofertas', () => {
    const out = applyFilters(games, { ...DEFAULT_FILTERS, platform: 'console' });
    expect(titles(out)).toEqual(['Gamma']);
    expect(out[0].offers.map((o) => o.store)).toEqual(['xbox']);
  });
  it('plataforma PC: quita las ofertas de consola', () => {
    const out = applyFilters(games, { ...DEFAULT_FILTERS, platform: 'pc' });
    expect(titles(out)).toContain('Gamma');
    expect(out.flatMap((g) => g.offers.map((o) => o.store))).not.toContain('xbox');
  });
  it('Nintendo cuenta como consola', () => {
    const gs = groupOffers([offer('steam', 'Hades', 17.49), offer('nintendo', 'Hades', 24.99)], 'hades');
    expect(applyFilters(gs, { ...DEFAULT_FILTERS, platform: 'console' })[0].offers.map((o) => o.store)).toEqual(['nintendo']);
    expect(applyFilters(gs, { ...DEFAULT_FILTERS, platform: 'pc' })[0].offers.map((o) => o.store)).toEqual(['steam']);
  });
});
