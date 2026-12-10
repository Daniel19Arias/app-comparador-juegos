import { describe, expect, it } from 'vitest';
import { discountOf, favoriteHits, launchedFavorites, pickFavorites, FAV_DISCOUNT_PCT, MAX_FAVS_PER_RUN } from '../favAlerts';
import { MAX_PER_RUN, planNotices } from '../bgNotify';
import type { Release } from '../releases';
import type { GameResult } from '../../services/grouping';

const money = (n: number, c: string) => `${n.toFixed(2)} ${c}`;
const fav = (key: string, title = key) => ({ key, title });
const game = (key: string, price: number, regular?: number): GameResult => ({
  key, title: key, mixedCurrency: false,
  best: { store: 'gog', gameTitle: key, storeGameId: '1', price, regularPrice: regular, currency: 'EUR', url: `https://g/${key}`, fetchedAt: '' },
  offers: [],
});
const rel = (title: string, kind: 'new' | 'upcoming', releaseDate: string | null, confirmed = true): Release => ({
  key: title, title, store: null, kind, releaseDate, confirmed, price: null, currency: null, discountPct: null, platforms: [], url: 'https://s/x',
});

describe('pickFavorites', () => {
  it('salta los que ya tienes y limita a 8', () => {
    const favs = Array.from({ length: 12 }, (_, i) => fav(`g${i}`));
    const r = pickFavorites(favs, ['g0']);
    expect(r).toHaveLength(MAX_FAVS_PER_RUN);
    expect(r[0].key).toBe('g1');
  });
});

describe('favoriteHits', () => {
  it('umbral de descuento: 30 % avisa, 29 % no', () => {
    expect(discountOf(70, 100)).toBe(30);
    expect(FAV_DISCOUNT_PCT).toBe(30);
    const g = new Map([['a', game('a', 70, 100)], ['b', game('b', 71, 100)]]);
    expect(favoriteHits([fav('a'), fav('b')], g, new Set()).map((h) => h.key)).toEqual(['a']);
  });
  it('mínimo histórico avisa aunque no haya descuento y tiene prioridad', () => {
    const g = new Map([['a', game('a', 10)], ['b', game('b', 50, 100)]]);
    const hits = favoriteHits([fav('a'), fav('b')], g, new Set(['a', 'b']));
    expect(hits.map((h) => h.kind)).toEqual(['low', 'low']);
  });
  it('sin precio normal no hay aviso de descuento', () => {
    expect(favoriteHits([fav('a')], new Map([['a', game('a', 1)]]), new Set())).toEqual([]);
  });
});

describe('launchedFavorites', () => {
  const today = '2026-12-10';
  it('avisa de un favorito recién lanzado (tienda o manual) y solo una vez por juego', () => {
    const l = launchedFavorites([fav('hades', 'Hades')], [], [rel('Hades', 'new', '2026-12-08'), rel('HADES', 'new', '2026-12-09')], today);
    expect(l).toEqual([{ id: 'r|hades', title: 'Hades', url: 'https://s/x' }]);
  });
  it('un próximo con fecha confirmada ya pasada cuenta; futuro, sin confirmar o sin fecha no', () => {
    expect(launchedFavorites([fav('a', 'A')], [], [rel('A', 'upcoming', '2026-12-10')], today)).toHaveLength(1);
    expect(launchedFavorites([fav('a', 'A')], [], [rel('A', 'upcoming', '2026-12-11')], today)).toEqual([]);
    expect(launchedFavorites([fav('a', 'A')], [], [rel('A', 'upcoming', '2026-12-09', false)], today)).toEqual([]);
    expect(launchedFavorites([fav('a', 'A')], [], [rel('A', 'new', null)], today)).toEqual([]);
  });
  it('ignora lanzamientos antiguos, juegos tenidos y no favoritos', () => {
    expect(launchedFavorites([fav('a', 'A')], [], [rel('A', 'new', '2026-10-01')], today)).toEqual([]);
    expect(launchedFavorites([fav('a', 'A')], ['a'], [rel('A', 'new', '2026-12-09')], today)).toEqual([]);
    expect(launchedFavorites([fav('b', 'B')], [], [rel('A', 'new', '2026-12-09')], today)).toEqual([]);
  });
});

describe('planNotices con favoritos y lanzamientos', () => {
  const favHits = favoriteHits([fav('a', 'Alpha')], new Map([['a', game('a', 7, 20)]]), new Set());
  const launches = launchedFavorites([fav('b', 'Beta')], [], [rel('Beta', 'new', '2026-12-09')], '2026-12-10');
  it('genera los textos y no repite', () => {
    const r = planNotices({ hits: [], free: [], seen: [], favHits, launches }, money);
    expect(r.notices.map((n) => n.title)).toEqual(['Alpha baja un 65 %', 'Beta ya está a la venta']);
    expect(planNotices({ hits: [], free: [], seen: r.seen, favHits, launches }, money).notices).toEqual([]);
  });
  it('un precio nuevo vuelve a avisar, el lanzamiento no', () => {
    const r = planNotices({ hits: [], free: [], seen: [], favHits, launches }, money);
    const cheaper = favoriteHits([fav('a', 'Alpha')], new Map([['a', game('a', 5, 20)]]), new Set());
    expect(planNotices({ hits: [], free: [], seen: r.seen, favHits: cheaper, launches }, money).notices).toHaveLength(1);
  });
  it('respeta el tope por comprobación', () => {
    const many = ['a', 'b', 'c', 'd', 'e'].map((k) => favoriteHits([fav(k)], new Map([[k, game(k, 1, 10)]]), new Set())[0]);
    expect(planNotices({ hits: [], free: [], seen: [], favHits: many }, money).notices).toHaveLength(MAX_PER_RUN);
  });
});
