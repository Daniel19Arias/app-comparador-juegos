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

test('iPhone: «Ver todo» de las ofertas abre la lista completa con filtro por tienda', async ({ page }) => {
  const deal = (i: number, store: string) => ({ game_title: `Juego ${i}`, store, url: `https://x/${i}`, image_url: null, price: 5 + i, currency: 'EUR', regular_price: 30, discount_pct: 50 + i, updated_at: new Date().toISOString() });
  await mockBackend(page, { deals: Array.from({ length: 14 }, (_, i) => deal(i, i % 2 ? 'gog' : 'steam')) });
  await page.goto('/?ios=1');
  await page.getByRole('button', { name: /Ver todo: Mejores ofertas/ }).click();
  await expect(page).toHaveURL(/\/ofertas/);
  await expect(page.getByRole('heading', { name: 'Mejores ofertas' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ofertas de GOG' })).toBeVisible();
  await page.getByRole('button', { name: 'Ofertas de GOG' }).click();
  await expect(page.getByRole('link', { name: /Juego 1\./ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Juego 0\./ })).toHaveCount(0);
});

test('iPhone: el inicio muestra las ofertas de tus favoritos y el buscador sugiere juegos populares', async ({ page }) => {
  const deal = (n: string) => ({ game_title: n, store: 'gog', url: 'https://x/' + n, image_url: null, price: 10, currency: 'EUR', regular_price: 20, discount_pct: 50, updated_at: new Date().toISOString() });
  await mockBackend(page, { deals: [deal('Hades'), deal('Celeste')] });
  await page.addInitScript(() => localStorage.setItem('favorites.v1', JSON.stringify([{ key: 'hades', title: 'Hades' }])));
  await page.goto('/?ios=1');
  await expect(page.getByRole('heading', { name: 'De tus favoritos' })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('link', { name: /Hades, de tus favoritos/ })).toBeVisible();
  // Sin recientes, al enfocar el buscador salen juegos populares.
  await page.getByLabel('Buscar juego').focus();
  await expect(page.getByRole('heading', { name: 'Populares' })).toBeVisible();
  await page.getByRole('button', { name: 'Sugerencia: Elden Ring' }).click();
  await expect(page.getByLabel('Buscar juego')).toHaveValue('Elden Ring');
});
