import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

test('iPhone: el orden de Favoritos se recuerda', async ({ page }) => {
  await mockBackend(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('favorites.v1')) localStorage.setItem('favorites.v1', JSON.stringify([{ key: 'hades', title: 'Hades' }]));
  });
  await page.goto('/?ios=1&fav=1');
  await page.getByLabel('Ordenar: A-Z').click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('favsort.v1'))).toBe('name');
  await page.reload();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('favsort.v1'))).toBe('name');
});

test('iPhone: se pueden borrar las búsquedas recientes', async ({ page }) => {
  await mockBackend(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('searches.v1')) localStorage.setItem('searches.v1', JSON.stringify(['Hades']));
  });
  await page.goto('/?ios=1');
  await page.getByLabel('Buscar juego').focus();
  await page.getByLabel('Borrar búsquedas recientes').click();
  await expect(page.getByLabel('Borrar búsquedas recientes')).toHaveCount(0);
});

test('iPhone: la ficha dice cuánto menos cuesta que en la siguiente tienda', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/juego/hades?ios=1');
  await expect(page.getByText(/menos que en/)).toBeVisible();
});
