import { describe, expect, it } from 'vitest';
import { bestOverTime, oneVersionPerStore, saleStats, type HistoryPoint } from '../priceHistory';
import { addFavorite, isFavorite, removeFavorite, type Favorite } from '../favorites';
import { removeAlert, upsertAlert, type PriceAlert } from '../alerts';
import { isOwnedIn, toggleOwned } from '../owned';
import { pickFavorites } from '../favAlerts';

const p = (price: number, at: number, title: string): HistoryPoint => ({ store: 'xbox', price, currency: 'EUR', at, title });

describe('varias versiones de un juego en la misma tienda', () => {
  const points = [p(69.99, 1, 'X para Xbox Series X|S'), p(19.99, 2, 'X para Xbox One'), p(59.99, 3, 'X para Xbox Series X|S')];

  it('no inventa bajadas ni mínimos mezclando versiones', () => {
    const series = bestOverTime(oneVersionPerStore(points, { xbox: 'X para Xbox Series X|S' }), 'EUR');
    expect(series.map((x) => x.price)).toEqual([69.99, 59.99]);
    expect(saleStats(series)?.drops).toBe(1);
  });
  it('sin oferta a la vista, se queda con la del dato más reciente', () => {
    expect(oneVersionPerStore(points).map((x) => x.price)).toEqual([69.99, 59.99]);
  });
  it('los precios vivos (sin título) no se descartan', () => {
    const live: HistoryPoint = { store: 'xbox', price: 9.99, currency: 'EUR', at: 9 };
    expect(oneVersionPerStore([...points, live])).toContain(live);
  });
});

describe('el mismo juego con la clave con o sin plataforma', () => {
  const fav = (key: string): Favorite => ({ key, title: key });
  const alert: PriceAlert = { key: 'elden ring ps4 ps5', title: 'ELDEN RING', target: 30, currency: 'EUR' };

  it('favoritos', () => {
    const list = [fav('elden ring ps4 ps5')];
    expect(isFavorite(list, 'elden ring')).toBe(true);
    expect(addFavorite(list, fav('elden ring'))).toBe(list);
    expect(removeFavorite(list, 'elden ring')).toEqual([]);
    expect(isFavorite(list, 'elden ring nightreign')).toBe(false);
  });
  it('avisos', () => {
    expect(upsertAlert([alert], { ...alert, key: 'elden ring', target: 20 })).toHaveLength(1);
    expect(removeAlert([alert], 'elden ring')).toEqual([]);
  });
  it('«Ya lo tengo»', () => {
    expect(isOwnedIn(['elden ring ps4 ps5'], 'elden ring')).toBe(true);
    expect(toggleOwned(['elden ring ps4 ps5'], 'elden ring')).toEqual([]);
    expect(pickFavorites([fav('elden ring')], ['elden ring ps4 ps5'])).toEqual([]);
  });
});
