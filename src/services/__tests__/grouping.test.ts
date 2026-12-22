import { describe, expect, it } from 'vitest';
import { displayTitle, offerPlatforms, groupOffers, normalizeTitle, isExtra, splitEdition, findGameForKey } from '../grouping';
import type { Offer, StoreId } from '../../stores/types';

const offer = (store: StoreId, gameTitle: string, price: number | null, currency = 'EUR'): Offer => ({
  store, gameTitle, storeGameId: `${store}-${gameTitle}-${price}`, price, currency,
  url: 'https://example.com', fetchedAt: '2025-01-01T00:00:00.000Z',
});

describe('normalizeTitle', () => {
  it('quita acentos, marcas y signos', () => {
    expect(normalizeTitle('Pokémon™: Edición  Épica®!')).toBe('pokemon edicion epica');
  });
  it('es insensible a mayúsculas', () => {
    expect(normalizeTitle('THE Witcher 3')).toBe('the witcher 3');
  });
});

describe('groupOffers', () => {
  it('deja una oferta por tienda (la más barata)', () => {
    const [g] = groupOffers(
      [offer('epic', 'Hades', 25), offer('epic', 'Hades', 20), offer('steam', 'Hades', 24)],
      'hades',
    );
    expect(g.offers.filter((o) => o.store === 'epic')).toHaveLength(1);
    expect(g.offers.find((o) => o.store === 'epic')?.price).toBe(20);
    expect(g.best?.store).toBe('epic');
  });

  it('pone los extras al final y ordena por relevancia', () => {
    const games = groupOffers(
      [offer('steam', 'Hades Soundtrack', 5), offer('steam', 'Super Hades Bros', 5), offer('steam', 'Hades II', 5), offer('steam', 'Hades', 5)],
      'hades',
    );
    expect(games.map((g) => g.title)).toEqual(['Hades', 'Hades II', 'Super Hades Bros', 'Hades Soundtrack']);
    expect(isExtra('Hades Soundtrack')).toBe(true);
  });

  it('nunca compara monedas distintas', () => {
    const [g] = groupOffers(
      [offer('steam', 'Game', 50, 'EUR'), offer('gog', 'Game', 40, 'EUR'), offer('epic', 'Game', 1, 'USD')],
      'game',
    );
    expect(g.best?.store).toBe('gog');
    expect(g.mixedCurrency).toBe(true);
    expect(g.offers[2].currency).toBe('USD');
  });

  it('empate de moneda -> gana la primera por orden de tienda', () => {
    const [g] = groupOffers([offer('steam', 'Game', 50, 'USD'), offer('gog', 'Game', 10, 'EUR')], 'game');
    expect(g.best?.currency).toBe('USD');
    expect(g.mixedCurrency).toBe(true);
  });

  it('una sola moneda -> mixedCurrency false', () => {
    const [g] = groupOffers([offer('steam', 'Game', 50), offer('gog', 'Game', null)], 'game');
    expect(g.mixedCurrency).toBe(false);
    expect(g.best?.store).toBe('steam');
  });
});

describe('ediciones', () => {
  const mk = (store: string, title: string, price: number) =>
    ({ store, gameTitle: title, storeGameId: `${store}${title}`, price, regularPrice: null, currency: 'EUR', url: 'https://x.test', fetchedAt: '' }) as never;

  it('une ediciones equivalentes entre tiendas', () => {
    expect(splitEdition('x digital deluxe edition')).toEqual({ base: 'x', edition: 'deluxe' });
    expect(splitEdition('x deluxe')).toEqual({ base: 'x', edition: 'deluxe' });
    const g = groupOffers([mk('steam', 'Game Deluxe Edition', 40), mk('gog', 'Game - Digital Deluxe Edition', 35)], 'game');
    expect(g).toHaveLength(1);
    expect(g[0].offers).toHaveLength(2);
  });
  it('no mezcla estándar con otras ediciones', () => {
    const g = groupOffers([mk('steam', 'Game', 20), mk('gog', 'Game Ultimate Edition', 50), mk('epic', 'Game Complete Edition', 45)], 'game');
    expect(g).toHaveLength(3);
  });
  it('el título que es solo la edición no se vacía', () => {
    expect(splitEdition('deluxe edition').edition).toBe('standard');
  });
});

describe('PlayStation «Edición Definitiva» = Ultimate de otras tiendas', () => {
  const o = (store: Offer['store'], title: string, price: number): Offer => ({ store, gameTitle: title, storeGameId: title + store, price, currency: 'EUR', url: 'u', fetchedAt: 'n' });
  it('se une a la Ultimate de Xbox y deja el precio más bajo como mejor', () => {
    const games = groupOffers([
      o('xbox', 'Red Dead Redemption 2: Ultimate Edition', 99.99),
      o('playstation', 'Red Dead Redemption 2: Edición Definitiva', 19.99),
    ], 'red dead redemption 2');
    expect(games).toHaveLength(1);
    expect(games[0].offers.map((x) => x.store).sort()).toEqual(['playstation', 'xbox']);
    expect(games[0].best?.store).toBe('playstation');
  });
  it('sin Ultimate en otra tienda no se toca', () => {
    expect(groupOffers([o('playstation', 'Juego X: Edición Definitiva', 20), o('xbox', 'Juego X', 30)], 'juego x')).toHaveLength(2);
  });
});

describe('findGameForKey', () => {
  const mk = (key: string, ...titles: string[]) => ({ key, offers: titles.map((gameTitle) => ({ gameTitle })) });
  it('clave exacta primero', () => {
    const games = [mk('red dead redemption 2', 'Red Dead Redemption 2'), mk('red dead redemption 2 ultimate edition', 'Red Dead Redemption 2: Edición Definitiva')];
    expect(findGameForKey(games, 'red dead redemption 2')?.key).toBe('red dead redemption 2');
  });
  it('título de una oferta de tienda: la «Edición Definitiva» de PlayStation vive bajo la clave «ultimate edition»', () => {
    const games = [mk('red dead online', 'Red Dead Online'), mk('red dead redemption 2 ultimate edition', 'Red Dead Redemption 2: Edición Definitiva', 'Red Dead Redemption 2 Ultimate Edition')];
    expect(findGameForKey(games, 'red dead redemption 2 edicion definitiva')?.key).toBe('red dead redemption 2 ultimate edition');
  });
  it('un único grupo que empieza por la clave; con varios o ninguno, null', () => {
    expect(findGameForKey([mk('hades ii', 'Hades II')], 'hades')?.key).toBe('hades ii');
    expect(findGameForKey([mk('hades ii', 'a'), mk('hades iii', 'b')], 'hades')).toBeNull();
    expect(findGameForKey([mk('portal', 'Portal')], 'hades')).toBeNull();
  });
  it('enlace de oferta sin plataforma: encuentra el juego aunque la tienda solo lo tenga con «para Xbox…»', () => {
    const games = [mk('battlefield 2042 para xbox one', 'Battlefield™ 2042 para Xbox One'), mk('battlefield 2042 para xbox one y xbox series x s', 'Battlefield™ 2042 para Xbox One y Xbox Series X|S')];
    expect(findGameForKey(games, 'battlefield 2042')?.key).toBe('battlefield 2042 para xbox one');
    expect(findGameForKey([mk('green hell vr', 'Green Hell VR'), mk('green hell xbox series x s', 'Green Hell Xbox Series X|S')], 'green hell')?.key).toBe('green hell xbox series x s');
  });
});

describe('joinVariants: la búsqueda y la ficha comparan el mismo juego entre plataformas', () => {
  const o = (store: Offer['store'], title: string, price: number): Offer => ({ store, gameTitle: title, storeGameId: title + store, price, currency: 'EUR', url: 'u', fetchedAt: 'n' });
  const join = (offers: Offer[], q: string) => groupOffers(offers, q, { joinVariants: true });

  it('FC 27 de Steam, PlayStation y Xbox van en la misma ficha', () => {
    const [g, ...rest] = join([
      o('steam', 'EA SPORTS FC™ 27', 34.99),
      o('playstation', 'EA SPORTS FC™ 27 Standard Edition PS4 & PS5', 31.99),
      o('xbox', 'EA SPORTS FC™ 27 Standard Edition Xbox One & Xbox Series X|S', 31.99),
    ], 'ea sports fc 27');
    expect(rest).toEqual([]);
    expect(g.key).toBe('ea sports fc 27');
    expect(g.title).toBe('EA SPORTS FC™ 27');
    expect(g.offers.map((x) => x.store).sort()).toEqual(['playstation', 'steam', 'xbox']);
  });
  it('si una tienda tiene dos versiones, compara la más barata y conserva la otra', () => {
    const [g] = join([o('xbox', 'Juego para Xbox One', 9.99), o('xbox', 'Juego para Xbox Series X|S', 19.99), o('steam', 'Juego', 14.99)], 'juego');
    expect(g.best?.gameTitle).toBe('Juego para Xbox One');
    expect(g.variants?.map((v) => v.gameTitle)).toEqual(['Juego para Xbox Series X|S']);
  });
  it('NO junta otro juego ni otra edición', () => {
    const keys = join([
      o('steam', 'Resident Evil 4', 19.99), o('steam', 'Resident Evil 4 (2005)', 4.99),
      o('xbox', 'Resident Evil 4 Gold Edition', 29.99), o('steam', 'Resident Evil 5', 7.99),
    ], 'resident evil 4').map((g) => g.key);
    expect(keys).toHaveLength(4);
  });
  it('sin la opción (ingesta) cada versión sigue aparte', () => {
    expect(groupOffers([o('steam', 'Juego', 10), o('xbox', 'Juego para Xbox One', 12)], 'juego')).toHaveLength(2);
  });
  it('un favorito guardado con la plataforma en el nombre sigue encontrando su juego', () => {
    const games = join([o('steam', 'ELDEN RING', 38.99), o('playstation', 'ELDEN RING PS4 & PS5', 40.99)], 'elden ring');
    expect(findGameForKey(games, 'elden ring ps4 ps5')?.key).toBe('elden ring');
  });
  it('plataformas y título para enseñar', () => {
    expect(offerPlatforms('Juego PS4 & PS5')).toBe('PS4 y PS5');
    expect(offerPlatforms('Juego (Xbox One y Xbox Series X|S)')).toBe('Xbox One y Xbox Series X|S');
    expect(offerPlatforms('ELDEN RING')).toBeNull();
    expect(displayTitle('Grand Theft Auto V (Xbox One y Xbox Series X|S)')).toBe('Grand Theft Auto V');
    expect(displayTitle('Battlefield™ 2042 para Xbox One')).toBe('Battlefield™ 2042');
    expect(displayTitle('Resident Evil 4 (2005)')).toBe('Resident Evil 4 (2005)');
  });
});
