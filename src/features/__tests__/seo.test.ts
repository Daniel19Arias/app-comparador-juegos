import { describe, it, expect } from 'vitest';
import { gameTitleTag } from '../seo';

describe('gameTitleTag', () => {
  it('con precio', () => expect(gameTitleTag(' Hades ', '12,99 €')).toBe('Hades desde 12,99 € | Comparador de Juegos'));
  it('sin precio', () => expect(gameTitleTag('Hades', null)).toBe('Hades | Comparador de Juegos'));
  it('recorta títulos largos', () => expect(gameTitleTag('x'.repeat(100), null).length).toBeLessThan(90));
});
