import { describe, expect, it } from 'vitest';
import { parseDeal, parseDeals } from '../deals';

const row = (over: Record<string, unknown> = {}) => ({
  game_title: 'Hades', store: 'gog', price: 12.49, regular_price: 24.99, discount_pct: 50, currency: 'EUR',
  country: 'ES', url: 'https://www.gog.com/game/hades', image_url: 'https://img.example/h.jpg', last_seen_at: '2025-01-01T00:00:00Z',
  ...over,
});

describe('parseDeal', () => {
  it('descarta ofertas de Nintendo con más del 80 % (feed no fiable) y deja las de otras tiendas', () => {
    expect(parseDeal(row({ store: 'nintendo', discount_pct: 91 }))).toBeNull();
    expect(parseDeal(row({ store: 'nintendo', discount_pct: 60 }))).not.toBeNull();
    expect(parseDeal(row({ store: 'steam', discount_pct: 91 }))).not.toBeNull();
  });
  it('mapea una fila válida', () => {
    expect(parseDeal(row())).toMatchObject({ title: 'Hades', store: 'gog', price: 12.49, regularPrice: 24.99, discountPct: 50, currency: 'EUR' });
  });
  it('acepta numeric como cadena y redondea el descuento', () => {
    expect(parseDeal(row({ price: '12.49', discount_pct: '49.6' }))).toMatchObject({ price: 12.49, discountPct: 50 });
  });
  it('descarta tienda desconocida, URL no http, moneda rara y descuento fuera de rango', () => {
    expect(parseDeal(row({ store: 'nope' }))).toBeNull();
    expect(parseDeal(row({ url: 'javascript:alert(1)' }))).toBeNull();
    expect(parseDeal(row({ currency: 'euro' }))).toBeNull();
    expect(parseDeal(row({ discount_pct: 0 }))).toBeNull();
    expect(parseDeal(row({ discount_pct: 140 }))).toBeNull();
    expect(parseDeal(row({ price: null }))).toBeNull();
    expect(parseDeal(row({ game_title: '  ' }))).toBeNull();
    expect(parseDeal(null)).toBeNull();
  });
  it('regular_price inválido o no mayor que el precio queda en null; imagen inválida se omite', () => {
    expect(parseDeal(row({ regular_price: 5 }))?.regularPrice).toBeNull();
    expect(parseDeal(row({ regular_price: null }))?.regularPrice).toBeNull();
    expect(parseDeal(row({ image_url: null }))?.imageUrl).toBeUndefined();
  });
});

describe('parseDeals', () => {
  it('devuelve [] si no es una lista', () => {
    expect(parseDeals({ message: 'error' })).toEqual([]);
    expect(parseDeals(null)).toEqual([]);
  });
  it('descarta filas inválidas y duplicados y respeta el máximo', () => {
    const body = [row(), row({ store: 'x' }), row(), row({ game_title: 'Celeste' }), row({ game_title: 'Hollow Knight' })];
    expect(parseDeals(body).map((d) => d.title)).toEqual(['Hades', 'Celeste', 'Hollow Knight']);
    expect(parseDeals(body, 2)).toHaveLength(2);
  });
});
