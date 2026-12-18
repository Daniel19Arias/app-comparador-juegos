import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const deal = { game_title: 'Hades', store: 'gog', url: 'https://x/hades', image_url: null, price: 10, currency: 'EUR', regular_price: 20, discount_pct: 50, updated_at: new Date().toISOString() };

/** La primera petición de ofertas falla (500) y las siguientes responden bien. */
async function failOnce(page: import('@playwright/test').Page) {
  let calls = 0;
  await page.route('**/rest/v1/featured_deals*', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    calls++;
    return calls === 1
      ? r.fulfill({ status: 500, headers: CORS, contentType: 'application/json', body: '{}' })
      : r.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: JSON.stringify([deal]) });
  });
}

test('si fallan las ofertas del inicio se avisa y «Reintentar» las carga', async ({ page }) => {
  await mockBackend(page);
  await failOnce(page);
  await page.goto('/');
  await expect(page.getByText('No hemos podido cargar las ofertas')).toBeVisible();
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('No hemos podido cargar las ofertas')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Hades/ }).first()).toBeVisible();
});

test('sin ofertas (lista vacía) no se avisa de ningún fallo', async ({ page }) => {
  await mockBackend(page, { deals: [] });
  await page.goto('/');
  await expect(page.getByLabel('Buscar juego')).toBeVisible();
  await page.waitForTimeout(800);
  await expect(page.getByText('No hemos podido cargar las ofertas')).toHaveCount(0);
});
