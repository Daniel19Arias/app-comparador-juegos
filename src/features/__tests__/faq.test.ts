import { describe, expect, it } from 'vitest';
import { madrid } from './_madrid';
import { gameFaq } from '../faq';
import type { Offer } from '../../stores/types';

const o = (store: Offer['store'], price: number | null, regularPrice?: number | null): Offer => ({ store, gameTitle: 'Hades', storeGameId: store, price, regularPrice, currency: 'EUR', url: 'https://x.test', fetchedAt: '2026-12-22T00:00:00Z' });

describe('gameFaq', () => {
  it('con ofertas e historial: mejor tienda, descuento real y mínimo con desde cuándo', () => {
    const gog = o('gog', 9.99, 24.99);
    const faq = gameFaq('Hades', [gog, o('steam', 12.5)], gog, { current: 9.99, lowest: 8.99, lowestAt: madrid(2026, 10, 27, 12), highest: 24.99 }, 'EUR', madrid(2026, 9, 5, 12));
    expect(faq[0].a).toContain('en GOG por');
    expect(faq[0].a).toContain('la siguiente tienda cobra');
    expect(faq[1].a).toContain('60 %');
    expect(faq[2].a).toContain('27 nov');
    expect(faq[2].a).toContain('desde el 5 oct');
  });
  it('sin precio normal ni historial: no afirma descuento ni mínimo', () => {
    const steam = o('steam', 12.5);
    const faq = gameFaq('Hades', [steam], steam, null, null, null);
    expect(faq[1].a).toMatch(/No hemos detectado ningún descuento/);
    expect(faq[2].a).toMatch(/Todavía no tenemos historial/);
  });
  it('sin ninguna oferta con precio: solo la pregunta del historial', () => {
    expect(gameFaq('X', [o('epic', null)], null, null, null, null)).toHaveLength(1);
  });
});
