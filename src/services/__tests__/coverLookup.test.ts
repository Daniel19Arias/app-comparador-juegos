import { describe, it, expect } from 'vitest';
import { pickCoverApp } from '../coverLookup';

const img = (id: number, hash = '') => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/${hash ? `${hash}/` : ''}capsule_231x87.jpg?t=1`;
const items = (...rows: [number, string, string?][]) => ({ items: rows.map(([id, name, hash]) => ({ type: 'app', id, name, tiny_image: img(id, hash) })) });
const HASH = '24f6ec304555c95bf5c1ee328ffa9caaea50a4f6';

describe('pickCoverApp', () => {
  it('elige el título que coincide aunque no sea el primero', () => {
    expect(pickCoverApp(items([1, 'Hades II'], [1145360, 'Hades']), 'Hades')).toEqual({ id: 1145360, hashed: false });
  });

  it('respuestas reales de Steam: «Grand Theft Auto VI» no se queda con la portada de Vice City', () => {
    expect(pickCoverApp(items([1546990, 'Grand Theft Auto: Vice City – The Definitive Edition']), 'Grand Theft Auto VI')).toBeNull();
  });

  it('«Fable» es el juego nuevo, no «Fable Anniversary»; y sin él, ninguno', () => {
    const old = [[288470, 'Fable Anniversary'], [204030, 'Fable - The Lost Chapters'], [787920, 'Running Fable']] as [number, string][];
    expect(pickCoverApp(items([2769570, 'Fable', HASH], ...old), 'Fable')).toEqual({ id: 2769570, hashed: true });
    expect(pickCoverApp(items(...old), 'Fable')).toBeNull();
  });

  it('acepta otra edición del mismo juego y descarta la banda sonora, la demo y los paquetes', () => {
    expect(pickCoverApp(items([870780, 'Control Ultimate Edition']), 'CONTROL')).toEqual({ id: 870780, hashed: false });
    expect(pickCoverApp(items([1, 'Unrailed! - Soundtrack'], [2, 'Unrailed! Demo']), 'Unrailed!')).toBeNull();
    expect(pickCoverApp({ items: [{ type: 'bundle', id: 9, name: 'Hades', tiny_image: '' }] }, 'Hades')).toBeNull();
  });

  it('null si nada coincide o la forma es inválida', () => {
    expect(pickCoverApp(items([1, 'Hades']), 'Celeste')).toBeNull();
    expect(pickCoverApp({}, 'Hades')).toBeNull();
    expect(pickCoverApp(null, 'Hades')).toBeNull();
    expect(pickCoverApp(items([1, 'Hades']), '')).toBeNull();
  });
});
