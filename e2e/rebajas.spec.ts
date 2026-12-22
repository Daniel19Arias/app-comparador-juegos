import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('/rebajas: eventos y ofertas grandes, sin desbordar', async ({ page }) => {
  const deal = (n: string, pct: number) => ({ game_title: n, store: 'steam', url: 'https://x/' + n, image_url: null, price: 10, currency: 'EUR', regular_price: 20, discount_pct: pct, updated_at: new Date().toISOString() });
  await mockBackend(page, { deals: [deal('Hades', 80), deal('Celeste', 20), { ...deal('Portal', 90), store: 'gog' }] });
  await page.goto('/rebajas?ios=1&nointro=1');
  await expect(page.getByText('Rebajas de Steam').first()).toBeVisible();
  await expect(page.getByText('Ofertas de Steam con -50 % o más')).toBeVisible();
  await expect(page.getByText('Hades').first()).toBeVisible();
  await expect(page.getByText('Celeste')).toHaveCount(0);
  await expect(page.getByText('Portal')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});

test('inicio → Rebajas en un toque, sin desbordar a 320 px', async ({ page }) => {
  await mockBackend(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/?ios=1&nointro=1');
  const link = page.getByRole('link', { name: 'Rebajas', exact: true });
  await expect(link).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await link.click();
  await expect(page).toHaveURL(/rebajas/);
});
