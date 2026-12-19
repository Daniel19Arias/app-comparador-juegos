import { describe, expect, it } from 'vitest';
import { outboundName, sanitizeEvents, screenName } from '../track';

describe('seguimiento anónimo', () => {
  it('pantallas sin clave de juego ni parámetros', () => {
    expect(screenName('/')).toBe('screen_inicio');
    expect(screenName('/juego/hades?x=1')).toBe('screen_ficha');
    expect(screenName('/novedades/')).toBe('screen_novedades');
    expect(screenName('/ajustes')).toBe('screen_ajustes');
  });
  it('enlaces de salida: solo la tienda, nunca la dirección', () => {
    expect(outboundName('https://store.steampowered.com/app/1145360')).toBe('out_steam');
    expect(outboundName('https://www.instant-gaming.com/es/?igr=x')).toBe('out_instantgaming');
    expect(outboundName('https://example.org/algo')).toBe('out_otro');
    expect(outboundName('mailto:a@b.c')).toBeNull();
    expect(outboundName('no es url')).toBeNull();
  });
  it('descarta nombres raros y topa los contadores', () => {
    expect(sanitizeEvents({ search: 3, 'Mal Nombre': 2, x: 1, favorite_add: 9999, nada: 0 })).toEqual({ search: 3, favorite_add: 500 });
  });
});
