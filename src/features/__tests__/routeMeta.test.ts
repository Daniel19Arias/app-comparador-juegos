import { describe, it, expect } from 'vitest';
import { metaForPath, SITE } from '../routeMeta';
import { titleForKey, trackedKeys } from '../staticGames';
import { STORE_PAGE_IDS } from '../storePages';

describe('metadatos por ruta (prerenderizado)', () => {
  it('el inicio lleva la canónica en la raíz', () => {
    const m = metaForPath('/');
    expect(m.canonical).toBe(`${SITE}/`);
    expect(m.title).toBe('Gangazo: compara precios de videojuegos');
  });
  it('un juego seguido tiene título, descripción y canónica propios', () => {
    const m = metaForPath('/juego/hades');
    expect(m.title).toBe('Hades: precio y ofertas | Gangazo');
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
    expect(m.h1).toBe('Ofertas de Epic Games');
    expect(metaForPath('/tienda/zzz').noindex).toBe(true);
    expect(metaForPath('/metodo').h1).toBe('Cómo comprobamos los precios');
  });
  it('títulos de 60 caracteres como mucho y descripciones de 120 a 160, sin repetir ninguno', () => {
    const fixed = ['/', '/novedades', '/ofertas', '/gratis', '/rebajas', '/juegos', '/instalar', '/metodo', '/legal', '/ajustes', '/cuenta', '/comentarios'];
    const unknown = ['/juego/zzz-no-existe', '/tienda/zzz', '/zzz'];
    const metas = [...fixed, ...unknown, ...STORE_PAGE_IDS.map((id) => `/tienda/${id}`), ...trackedKeys().map((k) => `/juego/${k}`)].map(metaForPath);
    expect(metas.filter((m) => m.title.length > 60).map((m) => m.title)).toEqual([]);
    expect(metas.filter((m) => m.description.length < 120 || m.description.length > 160).map((m) => m.description)).toEqual([]);
    expect(new Set(metas.map((m) => m.title)).size).toBe(metas.length);
    expect(new Set(metas.map((m) => m.description)).size).toBe(metas.length);
  });
  it('trackedKeys: claves únicas y con título', () => {
    const keys = trackedKeys();
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length).toBeGreaterThan(600);
    expect(keys.every((k) => titleForKey(k))).toBe(true);
  });
});
