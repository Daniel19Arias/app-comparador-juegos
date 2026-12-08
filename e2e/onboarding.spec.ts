import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test.describe('bienvenida', () => {
  test('sale en la primera visita, se cierra y no vuelve tras recargar', async ({ page }) => {
    await mockBackend(page, { firstVisit: true });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Así funciona' })).toBeVisible();
    await page.getByRole('button', { name: /Entendido/ }).click();
    await expect(page.getByRole('heading', { name: 'Así funciona' })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('heading', { name: '¿Qué juego buscas?' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Así funciona' })).toHaveCount(0);
  });

  test('quien ya la vio no la ve', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: '¿Qué juego buscas?' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Así funciona' })).toHaveCount(0);
  });
});
