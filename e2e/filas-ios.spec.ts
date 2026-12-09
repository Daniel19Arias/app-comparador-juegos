import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });
test('iPhone: tocar una fila de resultados abre la ficha, no la tienda', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/?ios=1');
  await page.getByLabel('Buscar juego').fill('hades');
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: /^Hades\./ }).first().click();
  await expect(page).toHaveURL(/\/juego\/hades/);
  await expect(page.getByRole('heading', { name: 'Hades' })).toBeVisible();
});
