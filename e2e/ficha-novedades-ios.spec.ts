import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

test('iPhone: la ficha muestra ahorro, mínimo registrado y tiendas, y cada tienda lleva su insignia', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/juego/hades?ios=1');
  await expect(page.getByLabel(/^Ahorras: /)).toBeVisible();
  await expect(page.getByLabel(/^Mínimo registrado: /)).toBeVisible();
  await expect(page.getByLabel('Tiendas: 2')).toBeVisible();
  await expect(page.getByRole('link', { name: /^GOG, tienda oficial, mejor precio/ })).toBeVisible();
});

test('iPhone: Novedades tiene destacado a lo grande y los próximos llevan hoja de calendario', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/novedades?ios=1');
  await expect(page.getByLabel(/^Destacado: /)).toBeVisible();
  await expect(page.getByText('Próximos lanzamientos')).toBeVisible();
  await expect(page.getByText('TBA').first()).toBeVisible();
});
