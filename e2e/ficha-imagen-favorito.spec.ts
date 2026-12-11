import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

test('iPhone: la ficha tiene botón de favorito y amplía la imagen', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/juego/hades?ios=1');
  await page.getByLabel('Añadir a favoritos').first().click();
  await expect(page.getByLabel('Quitar de favoritos').first()).toBeVisible();
  const saved = await page.evaluate(() => localStorage.getItem('favorites.v1'));
  expect(saved).toContain('hades');
  await page.getByLabel('Ver la imagen más grande').click();
  await expect(page.getByLabel('Cerrar imagen')).toBeVisible();
  await page.getByLabel('Cerrar imagen').click();
  await expect(page.getByLabel('Cerrar imagen')).toHaveCount(0);
});
