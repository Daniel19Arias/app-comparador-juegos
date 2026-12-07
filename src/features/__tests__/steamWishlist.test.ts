import { describe, it, expect } from 'vitest';
import { favoriteFromSteam, isSteamApiKey, parseOwnedGames, parseAppName, parseSteamId, parseWishlistAppIds } from '../steamWishlist';

describe('parseSteamId', () => {
  it('acepta el ID suelto o la URL /profiles/', () => {
    expect(parseSteamId('76561198000000000')).toBe('76561198000000000');
    expect(parseSteamId('https://steamcommunity.com/profiles/76561198000000000/')).toBe('76561198000000000');
    expect(parseSteamId('https://steamcommunity.com/profiles/76561198000000000/wishlist')).toBe('76561198000000000');
  });
  it('rechaza alias /id/ y basura', () => {
    expect(parseSteamId('https://steamcommunity.com/id/pepe')).toBeNull();
    expect(parseSteamId('123')).toBeNull();
    expect(parseSteamId('')).toBeNull();
  });
});

describe('parseWishlistAppIds', () => {
  it('extrae appids válidos y limita', () => {
    expect(parseWishlistAppIds({ response: { items: [{ appid: 10 }, { appid: 'x' }, null, { appid: 20 }] } })).toEqual([10, 20]);
    const many = { response: { items: Array.from({ length: 100 }, (_, i) => ({ appid: i + 1 })) } };
    expect(parseWishlistAppIds(many)).toHaveLength(40);
  });
  it('lista vacía u oculta => []; forma inválida => null', () => {
    expect(parseWishlistAppIds({ response: {} })).toEqual([]);
    expect(parseWishlistAppIds({ response: { items: 5 } })).toBeNull();
  });
});

describe('parseAppName / favoriteFromSteam', () => {
  it('solo juegos con éxito', () => {
    expect(parseAppName({ '1': { success: true, data: { name: ' Hades ', type: 'game' } } }, 1)).toBe('Hades');
    expect(parseAppName({ '1': { success: true, data: { name: 'Demo', type: 'demo' } } }, 1)).toBeNull();
    expect(parseAppName({ '1': { success: false } }, 1)).toBeNull();
  });
  it('el favorito usa la clave normalizada y la portada de Steam', () => {
    const f = favoriteFromSteam(1145360, 'Hades');
    expect(f.key).toBe('hades');
    expect(f.imageUrl).toContain('/apps/1145360/');
  });
});

describe('biblioteca', () => {
  it('parseOwnedGames: nombres; sin games => null', () => {
    expect(parseOwnedGames({ response: { games: [{ name: 'Hades' }, { name: ' ' }, {}, { name: 'Portal 2' }] } })).toEqual(['Hades', 'Portal 2']);
    expect(parseOwnedGames({ response: {} })).toBeNull();
  });
  it('isSteamApiKey exige 32 hexadecimales', () => {
    expect(isSteamApiKey('0123456789ABCDEF0123456789abcdef')).toBe(true);
    expect(isSteamApiKey('corta')).toBe(false);
  });
});
