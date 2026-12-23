import { describe, expect, it } from 'vitest';
import { homeBackAction } from '../backAction';
import { pctText } from '../pct';
import { primeWhenShort, type PrimeGame } from '../prime';
import { titleFromKey } from '../owned';
import { releaseFavorite, type Release } from '../releases';
import { isGreyCover } from '../../lib/imageSize';
import { launchedFavorites } from '../favAlerts';

describe('atrás en Android', () => {
  it('cierra la búsqueda, luego vuelve a Inicio y solo desde Inicio sale', () => {
    expect(homeBackAction({ query: 'hades', favorites: false })).toBe('clear-search');
    expect(homeBackAction({ query: '', favorites: true })).toBe('go-home');
    expect(homeBackAction({ query: '  ', favorites: false })).toBe('exit');
  });
});

it('el descuento lleva espacio que no se parte', () => expect(pctText(75)).toBe('-75\u00A0%'));

it('Prime: texto corto según la fecha', () => {
  const g: PrimeGame = { key: 'x', title: 'X', redeemOn: 'epic', from: Date.UTC(2026, 11, 3), until: null, available: true };
  expect(primeWhenShort(g)).toBe('Desde el 3 dic');
  expect(primeWhenShort({ ...g, until: Date.UTC(2027, 0, 5) })).toBe('Hasta el 5 ene');
  expect(primeWhenShort({ ...g, available: false })).toBe('Llega el 3 dic');
});

it('título legible desde la clave', () => expect(titleFromKey('ori and the blind forest 2')).toBe('Ori And The Blind Forest 2'));

it('seguir un lanzamiento desde Novedades avisa el día que sale', () => {
  const r = { key: 'k', title: 'Fable', kind: 'upcoming', store: null, releaseDate: '2027-02-23', confirmed: true, platforms: [], price: null, currency: null, imageUrl: null, url: 'https://x.es' } as unknown as Release;
  const fav = releaseFavorite(r);
  expect(launchedFavorites([fav], [], [r], '2027-02-22')).toEqual([]);
  expect(launchedFavorites([fav], [], [r], '2027-02-23').map((x) => x.title)).toEqual(['Fable']);
});

it('el recuadro gris de Steam no se usa como portada; la dirección buena sí', () => {
  expect(isGreyCover('https://cdn.cloudflare.steamstatic.com/steam/apps/2807960/header.jpg')).toBe(true);
  expect(isGreyCover('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2807960/c12d12ce3c7d217398d3fcad77427bfc9d57c570/header.jpg?t=1')).toBe(false);
  expect(isGreyCover('https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/header.jpg')).toBe(false);
});
