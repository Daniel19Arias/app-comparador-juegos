import { describe, expect, it } from 'vitest';
import { accentColor, DEFAULT_APPEARANCE, matchesTopics, parseAppearance, topicWords } from '../appearanceCore';

describe('apariencia', () => {
  it('valores inválidos vuelven a los de fábrica', () => {
    expect(parseAppearance('nope')).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance({ scheme: 'x', accent: 'y', textScale: 5, topics: ['z'] })).toEqual(DEFAULT_APPEARANCE);
  });
  it('nunca se ocultan todas las tiendas', () => {
    const all = ['steam', 'epic', 'gog', 'xbox', 'playstation', 'nintendo'];
    expect(parseAppearance({ hiddenStores: all }).hiddenStores).toEqual([]);
    expect(parseAppearance({ hiddenStores: ['epic', 'epic', 'foo'] }).hiddenStores).toEqual(['epic']);
  });
  it('acento: null por defecto y distinto en claro y oscuro', () => {
    expect(accentColor('default', false)).toBeNull();
    expect(accentColor('green', false)).not.toBe(accentColor('green', true));
  });
  it('temas y palabras propias filtran por título sin acentos', () => {
    const w = topicWords({ topics: ['rpg'], words: 'Metroidvanía' });
    expect(matchesTopics(['Final Fantasy VII Rebirth'], w)).toBe(true);
    expect(matchesTopics(['Ori y el Metroidvania'], w)).toBe(true);
    expect(matchesTopics(['Nada de nada'], w)).toBe(false);
    expect(matchesTopics(['Nada de nada'], [])).toBe(true);
  });
});
