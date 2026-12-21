import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('página de tienda: lista solo las ofertas de esa tienda y enlaza al método', async ({ page }) => {
  const deal = (n: string, store: string) => ({ game_title: n, store, url: 'https://x/' + n, image_url: null, price: 10, currency: 'EUR', regular_price: 20, discount_pct: 50, updated_at: new Date().toISOString() });
  await mockBackend(page, { deals: [deal('Hades', 'gog'), deal('Celeste', 'steam')] });
  await page.goto('/tienda/gog?ios=1&nointro=1');
  await expect(page.getByRole('heading', { name: 'Ofertas en GOG' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Hades\./ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Celeste\./ })).toHaveCount(0);
  await page.getByText('Cómo comprobamos los precios').click();
  await expect(page).toHaveURL(/metodo/);
  await expect(page.getByText('Nadie paga por aparecer')).toBeVisible();
});

test('Ajustes enlaza al método y /metodo no desborda a 320 px', async ({ page }) => {
  await mockBackend(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/ajustes?ios=1&nointro=1');
  await page.getByRole('link', { name: 'Cómo comprobamos los precios' }).click();
  await expect(page).toHaveURL(/metodo/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});
