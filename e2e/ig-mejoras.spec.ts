import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

test('iPhone: «Más vendidos» sale en el inicio y abre la ficha', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/?ios=1');
  await expect(page.getByText('Más vendidos')).toBeVisible();
  await page.getByRole('link', { name: /Hades, número 1 en Steam/ }).click();
  await expect(page).toHaveURL(/\/juego\/hades/);
});

test('el filtro de plataforma separa PC y consola', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/');
  await page.getByLabel('Buscar juego').fill('hades');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: /Hades/ }).first()).toBeVisible();
  await page.getByRole('radio', { name: 'PC' }).click();
  await expect(page.getByRole('link', { name: /Hades/ }).first()).toBeVisible();
  await page.getByRole('radio', { name: 'Consola' }).click();
  await expect(page.getByRole('link', { name: /Hades/ })).toHaveCount(0);
});

test('«Más vendidos»: un juego cuya portada no carga muestra su nombre sobre un color, no un hueco', async ({ page }) => {
  await mockBackend(page);
  await page.route('**/functions/v1/store-proxy*', (r) => {
    const target = decodeURIComponent(new URL(r.request().url()).searchParams.get('url') ?? '');
    if (!target.includes('featuredcategories')) return r.fallback();
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify({ top_sellers: { items: [{ id: 5246700, name: 'Defilade', type: 0, final_price: 1999, currency: 'EUR', discount_percent: 0, header_image: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/5246700/318c61bb0156ded3e25429d95f92d09a50b56f8c/header.jpg' }] } }) });
  });
  await page.goto('/?ios=1&nointro=1');
  await expect(page.getByText('Más vendidos')).toBeVisible();
  // La imagen se aborta en la prueba: el nombre sale en la portada y en el pie (2 veces), no un recuadro vacío.
  await expect(page.getByText('Defilade')).toHaveCount(2);
});
