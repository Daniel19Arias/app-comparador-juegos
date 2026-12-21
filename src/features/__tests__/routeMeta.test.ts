import { describe, it, expect } from 'vitest';
import { metaForPath, SITE } from '../routeMeta';
import { titleForKey, trackedKeys } from '../staticGames';

describe('metadatos por ruta (prerenderizado)', () => {
  it('el inicio lleva la canónica en la raíz', () => {
    const m = metaForPath('/');
    expect(m.canonical).toBe(`${SITE}/`);
    expect(m.title).toContain('Gangazo');
  });
  it('un juego seguido tiene título, descripción y canónica propios', () => {
    const m = metaForPath('/juego/hades');
    expect(m.title).toBe('Hades | Gangazo');
    expect(m.description).toContain('Hades');
    expect(m.canonical).toBe(`${SITE}/juego/hades`);
    expect(m.noindex).toBeUndefined();
  });
  it('acepta la clave con espacios codificados o sin codificar', () => {
    expect(metaForPath('/juego/dying%20light').h1).toBe('Dying Light');
    expect(metaForPath('/juego/dying light').canonical).toBe(`${SITE}/juego/dying%20light`);
  });
  it('un juego fuera de la lista no se indexa y no inventa un título', () => {
    const m = metaForPath('/juego/zzz-no-existe');
    expect(m.noindex).toBe(true);
    expect(m.canonical).toBe(`${SITE}/`);
  });
  it('las pantallas privadas llevan noindex', () => {
    expect(metaForPath('/ajustes').noindex).toBe(true);
    expect(metaForPath('/novedades').noindex).toBeUndefined();
  });
  it('páginas de tienda y método: título, canónica y h1 propios; tienda desconocida con noindex', () => {
    const m = metaForPath('/tienda/epic');
    expect(m.title).toBe('Ofertas de videojuegos en Epic Games | Gangazo');
    expect(m.canonical).toBe(`${SITE}/tienda/epic`);
    expect(m.h1).toBe('Ofertas en Epic Games');
    expect(metaForPath('/tienda/zzz').noindex).toBe(true);
    expect(metaForPath('/metodo').h1).toBe('Cómo comprobamos los precios');
  });
  it('trackedKeys: claves únicas y con título', () => {
    const keys = trackedKeys();
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length).toBeGreaterThan(600);
    expect(keys.every((k) => titleForKey(k))).toBe(true);
  });
});
