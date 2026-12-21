import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('inicio: franja de cifras reales y botón Buscar dentro del buscador', async ({ page }) => {
  const deal = (n: string, pct: number) => ({ game_title: n, store: 'gog', url: 'https://x/' + n, image_url: null, price: 10, currency: 'EUR', regular_price: 20, discount_pct: pct, updated_at: new Date().toISOString() });
  await mockBackend(page, { deals: [deal('Hades', 80), deal('Celeste', 40)] });
  await page.goto('/?ios=1&nointro=1');
  await expect(page.getByText('Ofertas activas', { exact: true })).toBeVisible();
  await expect(page.getByText('-80%', { exact: true }).first()).toBeVisible();
  const box = page.getByPlaceholder(/Buscar juegos/);
  await box.fill('hades');
  await expect(page.getByRole('button', { name: 'Buscar', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page.getByText('Hades').first()).toBeVisible();
});
