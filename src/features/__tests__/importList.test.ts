import { describe, expect, it } from 'vitest';
import { favoritesFromTitles, parsePastedTitles } from '../importList';

describe('parsePastedTitles', () => {
  it('uno por línea, con viñetas y duplicados', () => {
    expect(parsePastedTitles('1. Hades\n- Celeste\n• hades\n\n  Doom Eternal  ')).toEqual(['Hades', 'Celeste', 'Doom Eternal']);
  });
  it('separa por punto y coma y mantiene las comas del título', () => {
    expect(parsePastedTitles("Baldur's Gate 3, Enhanced; Hollow Knight")).toEqual(["Baldur's Gate 3, Enhanced", 'Hollow Knight']);
  });
  it('descarta líneas larguísimas y respeta el máximo', () => {
    expect(parsePastedTitles('x'.repeat(90))).toEqual([]);
    expect(parsePastedTitles('a\nb\nc', 2)).toEqual(['a', 'b']);
  });
  it('favoritos con clave normalizada', () => {
    expect(favoritesFromTitles(['Hades II'])).toEqual([{ key: 'hades ii', title: 'Hades II' }]);
  });
});
