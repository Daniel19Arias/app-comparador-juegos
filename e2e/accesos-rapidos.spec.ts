import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('inicio: accesos rápidos llevan a Novedades y no desbordan a 320 px', async ({ page }) => {
  await mockBackend(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/?ios=1&nointro=1');
  await expect(page.getByRole('link', { name: 'Ofertas', exact: true })).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(over).toBe(false);
  await page.getByRole('link', { name: 'Novedades', exact: true }).first().click();
  await expect(page).toHaveURL(/novedades/);
});
