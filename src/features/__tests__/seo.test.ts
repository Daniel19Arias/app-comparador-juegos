import { describe, it, expect } from 'vitest';
import { gameDescription, gameTitleTag, trackedGameTitles } from '../seo';

describe('trackedGameTitles', () => {
  it('usa la clave normalizada de la app y se queda con el primer título', () => {
    const m = trackedGameTitles(['The Witcher 3: Wild Hunt', 'Pokémon™', 'the witcher 3 wild hunt', '™']);
    expect([...m.entries()]).toEqual([['the witcher 3 wild hunt', 'The Witcher 3: Wild Hunt'], ['pokemon', 'Pokémon™']]);
  });
});

describe('gameDescription', () => {
  it('nombra el juego y las tiendas', () => expect(gameDescription(' Hades ')).toMatch(/^Compara el precio de Hades en Steam/));
});

describe('gameTitleTag', () => {
  it('con precio', () => expect(gameTitleTag(' Hades ', '12,99 €')).toBe('Hades desde 12,99 € | Comparador de Juegos'));
  it('sin precio', () => expect(gameTitleTag('Hades', null)).toBe('Hades | Comparador de Juegos'));
  it('recorta títulos largos', () => expect(gameTitleTag('x'.repeat(100), null).length).toBeLessThan(90));
});
