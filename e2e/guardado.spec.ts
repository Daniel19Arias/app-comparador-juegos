import { expect, test } from '@playwright/test';
import { mockBackend } from './helpers';

test.describe('datos guardados en el navegador', () => {
  test('un favorito sigue ahí tras recargar', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');
    await page.getByLabel('Buscar juego').fill('hades');
    await page.getByRole('button', { name: 'Añadir a favoritos' }).first().click();
    await expect(page.getByRole('button', { name: 'Quitar de favoritos' }).first()).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: /Buscar precios de Hades/ })).toBeVisible();
  });

  test('un aviso de precio se guarda y, al abrir el inicio, sale el banner al cumplirse', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/juego/hades');
    await page.getByLabel('Precio objetivo en EUR').fill('100');
    await page.getByRole('button', { name: 'Crear aviso de precio' }).click();
    await expect(page.getByText(/Aviso activo: 100,00/)).toBeVisible();

    // Hades cuesta 12,49 € (< 100): al abrir el inicio debe avisar.
    await page.goto('/');
    await expect(page.getByRole('alert')).toContainText('Hades');
    await expect(page.getByRole('alert')).toContainText('tu objetivo 100,00');
  });
});
