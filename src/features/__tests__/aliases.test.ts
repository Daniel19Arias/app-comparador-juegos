import { describe, expect, it } from 'vitest';
import games from '../../../data/tracked-games.json';
import { normalizeTitle, splitEdition } from '../../services/grouping';
import { aliasFor } from '../aliases';

describe('aliases de fichas', () => {
  it('lleva al nombre con el que las tiendas venden el juego', () => {
    expect(aliasFor('the witcher 3 wild hunt')).toBe('the witcher 3 wild hunt remastered');
    expect(aliasFor('skyrim')).toBe('the elder scrolls v skyrim special edition');
    expect(aliasFor('elden ring')).toBeUndefined();
  });

  it('los títulos seguidos no llevan entidades HTML', () => {
    expect(games.games.filter((t) => /&[a-z]+;|&#\d+;/.test(t))).toEqual([]);
  });

  it('«Edición Juego del Año» es la misma edición que GOTY', () => {
    expect(splitEdition(normalizeTitle('Sekiro™: Shadows die twice - Edición Juego del Año'))).toEqual(splitEdition(normalizeTitle('Sekiro™: Shadows Die Twice - GOTY Edition')));
  });
});
