import { describe, it, expect } from 'vitest';
import { madrid } from './_madrid';
import { gameTitleTag, freeTitleTag } from '../seo';

describe('gameTitleTag', () => {
  it('con precio', () => expect(gameTitleTag(' Hades ', '12,99 €')).toBe('Hades desde 12,99 € | Gangazo'));
  it('sin precio', () => expect(gameTitleTag('Hades', null)).toBe('Hades: precio y ofertas | Gangazo'));
  it('no pasa de 60 caracteres: primero sobra la marca y después el final del nombre, nunca el precio', () => {
    const name = 'Pathfinder: Wrath of the Righteous - Enhanced Edition';
    expect(gameTitleTag(name, null)).toBe(name);
    const long = gameTitleTag(name, '12,99 €');
    expect(long).toHaveLength(60);
    expect(long).toMatch(/^Pathfinder: .*… desde 12,99 €$/);
  });
});

describe('freeTitleTag', () => {
  it('con juegos: título con el juego, la tienda y la fecha; sin juegos: null', () => {
    const now = madrid(2026, 11, 22, 9);
    expect(freeTitleTag([{ title: 'Demonic Mahjong', store: 'epic' }], now)).toBe('Gratis hoy 22 dic: Demonic Mahjong (Epic Games) | Gangazo');
    expect(freeTitleTag([{ title: 'A', store: 'epic' }, { title: 'B', store: 'epic' }], now)).toContain('y 1 más');
    expect(freeTitleTag([], now)).toBeNull();
  });
});
