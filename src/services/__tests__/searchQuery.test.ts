import { describe, expect, it } from 'vitest';
import { dropUnrelated, groupOffers, matchRank } from '../grouping';
import { correctQuery, expandNickname } from '../searchQuery';
import { suggest } from '../../features/suggest';
import { xboxFallbacks } from '../../stores/xbox';
import type { Offer, StoreId } from '../../stores/types';

const offer = (store: StoreId, gameTitle: string, price = 10): Offer => ({ store, gameTitle, storeGameId: gameTitle, price, currency: 'EUR', url: 'u', fetchedAt: '' });

describe('matchRank', () => {
  it.each([
    ['DARK SOULS™ III', 'dark souls 3', 0],
    ['Grand Theft Auto V', 'grand theft auto 5', 0],
    ['FINAL FANTASY VII REBIRTH', 'final fantasy 7', 1],
    ["Marvel's Spider-Man 2", 'spiderman', 2],
    ['S.T.A.L.K.E.R. 2: Heart of Chornobyl', 'stalker 2', 1],
    ['R.E.P.O.', 'repo', 0],
    ['Hollow Knight', 'hollow kni', 1],
    ['Kingdom Come: Deliverance', 'deliverance king', 3],
    ['Red Dead Redemption 2', 'read dead redemption 2', 3],
    ['The Last Kich Of Us', 'the last of us', 3],
    ['DARK SOULS™ II', 'dark souls 3', 4],
    ['From Shadows', 'sekiro shadows die twice', 5],
    ['El Escudero Valiente', 'sequiro', 5],
    ['Aliens vs. Constructor', 'constructor', 2],
    ['R.E.P.O.', 'r e p o', 0],
  ])('«%s» para «%s» = %i', (title, query, rank) => expect(matchRank(title, query)).toBe(rank));
});

describe('resultados', () => {
  it('solo quita lo que no tiene que ver si hay algo que sí', () => {
    const games = groupOffers([offer('nintendo', 'From Shadows', 1), offer('steam', 'Sekiro')], 'sekiro', { joinVariants: true });
    expect(dropUnrelated(games, 'sekiro').map((g) => g.title)).toEqual(['Sekiro']);
    expect(dropUnrelated(games, 'otra cosa')).toHaveLength(2);
  });
  it('une ediciones que cada tienda nombra en un idioma', () => {
    const one = (a: string, b: string) => groupOffers([offer('steam', a), offer('epic', b)], 'x', { joinVariants: true }).length;
    expect(one('Ghost of Tsushima: VERSIÓN DEL DIRECTOR', "Ghost of Tsushima DIRECTOR'S CUT")).toBe(1);
    expect(one('Hogwarts Legacy: Edición Digital Deluxe', 'Hogwarts Legacy: Digital Deluxe Edition')).toBe(1);
    expect(one("Marvel's Spider-Man Remasterizado", "Marvel's Spider-Man Remastered")).toBe(1);
    expect(one('Resident Evil 4', 'Resident Evil 4 (2005)')).toBe(2);
    expect(one('Call of Duty: Modern Warfare 3', 'Call of Duty: Modern Warfare III')).toBe(2);
  });
  it('la mejora de Switch 2 va detrás del juego', () => {
    const t = groupOffers([offer('nintendo', 'Zelda: BOTW – Nintendo Switch 2 Edition', 9.99), offer('nintendo', 'Zelda: BOTW', 69.99)], 'zelda', { joinVariants: true }).map((g) => g.title);
    expect(t[0]).toBe('Zelda: BOTW');
  });
});

describe('apodos', () => {
  it.each([
    ['gta 6', 'Grand Theft Auto 6'], ['GTA V', 'Grand Theft Auto V'], ['gta', 'Grand Theft Auto'], ['cod mw3', 'Call of Duty Modern Warfare 3'], ['cod bo6', 'Call of Duty Black Ops 6'],
    ['re4', 'Resident Evil 4'], ['ff7', 'Final Fantasy 7'], ['ds3', 'Dark Souls 3'], ['ac shadows', "Assassin's Creed Shadows"], ['civ 6', 'Civilization 6'], ['bg3', "Baldur's Gate 3"],
  ])('%s → %s', (a, b) => expect(expandNickname(a)).toBe(b));
  it.each(['hades', 'code vein', 'ac', 'ffx', 'reanimal', 'civil war', 'dead cells', 'constructor', 'rematch', 'bfg'])('«%s» se queda igual', (q) => {
    if (q !== 'ffx') expect(expandNickname(q)).toBeNull();
    else expect(expandNickname(q)).toBe('Final Fantasy X');
  });
});

describe('erratas', () => {
  it.each([
    ['sequiro', 'sekiro'], ['hogwart legasy', 'hogwarts legacy'], ['cyberpank', 'cyberpunk'], ['zelta', 'zelda'], ['eldenring', 'elden ring'], ['fornite', 'fortnite'], ['witcehr 3', 'witcher 3'],
  ])('%s → %s', (a, b) => expect(correctQuery(a)).toBe(b));
  it.each(['sekiro', 'hades', 'dark souls 3', 'asdfgh', 'xq', ''])('«%s» no se toca', (q) => expect(correctQuery(q)).toBeNull());
});

describe('sugerencias y Xbox', () => {
  const catalog = ["Baldur's Gate 3", 'Dark Souls III', 'Sekiro: Shadows Die Twice', 'Hades'];
  it('el buscador sugiere con apodos, erratas y cifras', () => {
    const titles = (q: string) => suggest(q, [], catalog).map((x) => x.title);
    expect(titles('bg3')).toEqual(["Baldur's Gate 3"]);
    expect(titles('sequiro')).toEqual(['Sekiro: Shadows Die Twice']);
    expect(titles('dark souls 3')).toEqual(['Dark Souls III']);
    expect(titles('zzzz')).toEqual([]);
  });
  it('Xbox: comienzos más cortos', () => {
    expect(xboxFallbacks('Sekiro™: Shadows Die Twice')).toEqual(['Sekiro Shadows', 'Sekiro']);
    expect(xboxFallbacks('the witcher 3')).toEqual(['the witcher 3', 'the witcher']);
    expect(xboxFallbacks('hades')).toEqual([]);
  });
});
