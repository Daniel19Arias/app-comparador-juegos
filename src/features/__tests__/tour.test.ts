import { describe, it, expect } from 'vitest';
import { tourSteps, favoriteDemoMessage, ACCOUNT_BENEFITS } from '../tour';

describe('guía de bienvenida', () => {
  it('con cuentas termina ofreciendo iniciar sesión, con sus ventajas', () => {
    const s = tourSteps(true, 'iPhone');
    expect(s.at(-1)!.demo).toBe('account');
    expect(s.at(-1)!.title).toMatch(/iniciar sesión/i);
    expect(ACCOUNT_BENEFITS.length).toBeGreaterThanOrEqual(3);
  });
  it('sin cuentas termina explicando que todo queda en el dispositivo y no habla de cuentas que no existen', () => {
    const s = tourSteps(false, 'móvil');
    expect(s.at(-1)!.demo).toBe('local');
    expect(s.at(-1)!.text).toContain('móvil');
    expect(s.some((x) => x.demo === 'account')).toBe(false);
  });
  it('enseña todos los apartados y las claves son únicas', () => {
    const s = tourSteps(true, 'iPhone');
    expect(new Set(s.map((x) => x.key)).size).toBe(s.length);
    expect(s.map((x) => x.demo)).toEqual(expect.arrayContaining(['compare', 'deals', 'favorite', 'verdict', 'news', 'import']));
  });
  it('el demo de favoritos guía paso a paso', () => {
    expect(favoriteDemoMessage(false, null)).toMatch(/marcador/);
    expect(favoriteDemoMessage(true, null)).toMatch(/elige/);
    expect(favoriteDemoMessage(true, 'si baja de 9,99 €')).toContain('si baja de 9,99 €');
  });
});
