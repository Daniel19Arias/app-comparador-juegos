import { describe, expect, it } from 'vitest';
import { pickRegionalOffer, sortCountryPrices, type CountryPrice } from '../otherCountries';
import { fetchCountryPrices, clearOtherCountriesCache } from '../../services/otherCountries';
import { StoreError } from '../../stores/errors';
import type { Offer, StoreAdapter } from '../../stores/types';

const offer = (store: Offer['store'], price: number | null, currency: string, title = 'Hades'): Offer => ({
  store, gameTitle: title, storeGameId: `${store}1`, price, currency, url: `https://x/${store}`, fetchedAt: '2026-01-01',
});
const ok = (code: string, price: number, currency: string): CountryPrice => ({ code, name: code, status: 'ok', offer: offer('steam', price, currency) });

describe('sortCountryPrices', () => {
  it('agrupa por moneda y ordena por precio; sin precio y fallos al final', () => {
    const list: CountryPrice[] = [
      { code: 'MX', name: 'MX', status: 'error' },
      ok('US', 20, 'USD'),
      { code: 'GB', name: 'GB', status: 'none' },
      ok('ES', 17, 'EUR'),
      ok('DE', 15, 'EUR'),
    ];
    // Moneda en orden de aparición: USD, luego EUR.
    expect(sortCountryPrices(list).map((c) => c.code)).toEqual(['US', 'DE', 'ES', 'GB', 'MX']);
  });
  it('un «ok» sin precio cuenta como sin precio', () => {
    const bad: CountryPrice = { code: 'ES', name: 'ES', status: 'ok', offer: offer('steam', null, 'EUR') };
    expect(sortCountryPrices([bad, ok('US', 1, 'USD')]).map((c) => c.code)).toEqual(['US', 'ES']);
  });
});

describe('pickRegionalOffer', () => {
  it('elige la más barata del juego y descarta otras sin precio', () => {
    const o = pickRegionalOffer([offer('steam', 20, 'USD'), offer('xbox', 15, 'USD'), offer('playstation', null, 'USD')], 'hades', 'Hades');
    expect(o?.store).toBe('xbox');
  });
  it('null si no está el juego o no hay precio', () => {
    expect(pickRegionalOffer([offer('steam', 5, 'USD', 'Otro juego')], 'hades', 'Hades')).toBeNull();
    expect(pickRegionalOffer([offer('steam', null, 'USD')], 'hades', 'Hades')).toBeNull();
  });
});

describe('fetchCountryPrices', () => {
  const countries = [
    { code: 'ES', name: 'España', currency: 'EUR' },
    { code: 'US', name: 'Estados Unidos', currency: 'USD' },
    { code: 'GB', name: 'Reino Unido', currency: 'GBP' },
    { code: 'MX', name: 'México', currency: 'MXN' },
  ];
  const adapter = (id: StoreAdapter['id'], fn: (c: string) => Promise<Offer[]>): StoreAdapter => ({ id, name: id, search: (_q, c = 'ES') => fn(c) });

  it('tolera fallos parciales: una tienda caída no oculta a la otra', async () => {
    clearOtherCountriesCache();
    const a = adapter('steam', async (c) => { if (c === 'GB') throw new StoreError('http', 'steam'); return [offer('steam', c === 'US' ? 20 : 17, c === 'US' ? 'USD' : 'EUR')]; });
    const b = adapter('xbox', async () => { throw new StoreError('http', 'xbox'); });
    const r = await fetchCountryPrices({ key: 'hades', title: 'Hades' }, undefined, [a, b], countries);
    expect(r.find((c) => c.code === 'US')?.status).toBe('ok');
    expect(r.find((c) => c.code === 'GB')?.status).toBe('error'); // fallaron todas
    expect(r.map((c) => c.code)).toEqual(['ES', 'MX', 'US', 'GB']);
  });

  it('no cachea si hubo fallos y sí si todo fue bien', async () => {
    clearOtherCountriesCache();
    let calls = 0;
    const a = adapter('steam', async () => { calls++; return [offer('steam', 10, 'EUR')]; });
    await fetchCountryPrices({ key: 'hades', title: 'Hades' }, undefined, [a], countries);
    await fetchCountryPrices({ key: 'hades', title: 'Hades' }, undefined, [a], countries);
    expect(calls).toBe(4);
  });

  it('rechaza si ya está cancelado', async () => {
    const c = new AbortController();
    c.abort();
    await expect(fetchCountryPrices({ key: 'hades', title: 'Hades' }, c.signal, [], countries)).rejects.toThrow();
  });
});
