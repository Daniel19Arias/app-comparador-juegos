import { describe, it, expect } from 'vitest';
import { activeSection } from '../webNav';

describe('sección activa de la navegación web', () => {
  it('marca cada pantalla principal', () => {
    expect(activeSection('/')).toBe('buscar');
    expect(activeSection('/', '0')).toBe('buscar');
    expect(activeSection('/', '1')).toBe('favoritos');
    expect(activeSection('/novedades')).toBe('novedades');
    expect(activeSection('/ajustes')).toBe('ajustes');
  });
  it('la ficha y las pantallas secundarias no marcan ninguna', () => {
    expect(activeSection('/juego/hades')).toBeNull();
    expect(activeSection('/ofertas')).toBeNull();
    expect(activeSection('/legal')).toBeNull();
  });
});
