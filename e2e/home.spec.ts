import { expect, test } from '@playwright/test';
import { FREE_GAME, hasNoHorizontalOverflow, mockBackend } from './helpers';

test.describe('inicio', () => {
  test('muestra el buscador, juegos gratis y el acceso a Novedades', async ({ page }) => {
    await mockBackend(page, { free: [FREE_GAME] });
    await page.goto('/');
    await expect(page.getByLabel('Buscar juego')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gratis esta semana' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Mark of the Deep/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Novedades y próximos lanzamientos' })).toBeVisible();
  });

  // Regresión: la cabecera se desbordaba por la derecha en móvil al añadir el botón Novedades.
  for (const width of [320, 390, 639, 700, 1100]) {
    test(`sin desbordamiento horizontal a ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await mockBackend(page, { free: [FREE_GAME] });
      await page.goto('/');
      await expect(page.getByLabel('Buscar juego')).toBeVisible();
      expect(await hasNoHorizontalOverflow(page)).toBe(true);
    });
  }
});
