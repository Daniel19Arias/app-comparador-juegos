import { describe, expect, it } from 'vitest';
import { groupOffers } from '../../services/grouping';
import type { Offer, StoreId } from '../../stores/types';
import { savingsAmount, savingsLine } from '../savings';
import { describeFailures, missingStoresText } from '../failures';
import { spokenBestPrice } from '../money';
import { isViewMode } from '../viewMode';

const offer = (store: StoreId, price: number | null, currency = 'EUR', extra: object = {}): Offer => ({
  store, gameTitle: 'Alpha', storeGameId: `${store}-a`, price, currency,
  url: 'https://example.com', fetchedAt: '2025-01-01T00:00:00.000Z', ...extra,
});
const game = (offers: Offer[]) => groupOffers(offers, 'alpha')[0];
const plain = (s: string | null) => s?.replace(/ /g, ' ') ?? null;

describe('savingsLine', () => {
  it('compara con la oferta más cara de la misma moneda', () => {
    const g = game([offer('steam', 29.99), offer('gog', 22.99), offer('epic', 25)]);
    expect(savingsAmount(g)).toEqual({ amount: 7, currency: 'EUR', basis: 'priciest' });
    expect(plain(savingsLine(g))).toBe('Ahorras 7,00 € frente a la más cara');
  });
  it('si la mejor oferta está rebajada, el ahorro es el de esa rebaja', () => {
    const g = game([offer('steam', 59.99), offer('gog', 17.99, 'EUR', { regularPrice: 59.99 })]);
    expect(savingsAmount(g)).toEqual({ amount: 42, currency: 'EUR', basis: 'regular' });
  });
  it('ignora otras monedas', () => {
    const g = game([offer('steam', 20), offer('gog', 15), offer('epic', 90, 'USD')]);
    expect(savingsAmount(g)?.amount).toBe(5);
  });
  it('con una sola oferta usa regularPrice si existe', () => {
    const g = game([offer('gog', 19.99, 'EUR', { regularPrice: 29.99 })]);
    expect(plain(savingsLine(g))).toBe('Ahorras 10,00 € sobre el precio habitual');
  });
  it('sin base fiable no hay línea', () => {
    expect(savingsLine(game([offer('gog', 19.99)]))).toBeNull();
    expect(savingsLine(game([offer('gog', 19.99, 'EUR', { regularPrice: 19.99 })]))).toBeNull();
    expect(savingsLine(game([offer('gog', 19.99, 'EUR', { regularPrice: null })]))).toBeNull();
    expect(savingsLine(game([offer('steam', 10), offer('gog', 9.8)]))).toBeNull(); // diferencia < 5 %
    expect(savingsLine(game([offer('steam', null), offer('gog', null)]))).toBeNull();
  });
});

describe('describeFailures', () => {
  it('null sin fallos', () => expect(describeFailures([])).toBeNull());
  it('mismo motivo: una sola explicación', () => {
    const d = describeFailures([
      { store: 'epic', name: 'Epic Games', reason: 'Tiempo de espera agotado' },
      { store: 'xbox', name: 'Xbox', reason: 'Tiempo de espera agotado' },
    ]);
    expect(d).toEqual({ summary: 'No respondieron: Epic Games, Xbox', detail: 'Tiempo de espera agotado' });
  });
  it('motivos distintos: detalle por tienda', () => {
    const d = describeFailures([
      { store: 'epic', name: 'Epic Games', reason: 'Tiempo de espera agotado' },
      { store: 'xbox', name: 'Xbox', reason: 'Sin conexión con la tienda' },
    ]);
    expect(d?.detail).toBe('Epic Games: tiempo de espera agotado. Xbox: sin conexión con la tienda');
  });
});

describe('missingStoresText', () => {
  const f = (name: string) => ({ store: 'steam' as const, name, reason: 'x' });
  it('dice qué tiendas faltan en la comparación', () => {
    expect(missingStoresText([])).toBeNull();
    expect(missingStoresText([f('Steam')])).toBe('Steam no ha respondido y podría ser más barato.');
    expect(missingStoresText([f('Steam'), f('GOG'), f('Xbox')])).toBe('Steam, GOG y Xbox no han respondido y podrían ser más baratas.');
  });
});

describe('accesibilidad y modo de vista', () => {
  it('etiqueta de la placa', () => {
    expect(spokenBestPrice(19.99, 'EUR', 'GOG', 40)).toBe('Mejor precio 19,99 euros en GOG, 40 % menos');
    expect(spokenBestPrice(19.99, 'USD', 'GOG', null)).toBe('Mejor precio 19,99 USD en GOG');
  });
  it('valida el modo guardado', () => {
    expect(isViewMode('list')).toBe(true);
    expect(isViewMode('x')).toBe(false);
  });
});
