import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

const deal = { game_title: 'Hades', store: 'gog', url: 'https://tienda.test/hades', image_url: null, price: 10, currency: 'EUR', regular_price: 20, discount_pct: 50, updated_at: new Date().toISOString() };

test('web: tocar una oferta del inicio abre la ficha del juego, no la tienda', async ({ page, context }) => {
  await mockBackend(page, { deals: [deal] });
  let popups = 0;
  context.on('page', () => { popups++; });
  await page.goto('/');
  await page.getByRole('link', { name: /Hades.*Abre la ficha/ }).first().click();
  await expect(page).toHaveURL(/\/juego\/hades/);
  expect(popups).toBe(0);
});

test('web: tocar un resultado de búsqueda abre la ficha del juego', async ({ page, context }) => {
  await mockBackend(page);
  let popups = 0;
  context.on('page', () => { popups++; });
  await page.goto('/');
  await page.getByLabel('Buscar juego').fill('hades');
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: /^Hades\..*Abre la ficha/ }).first().click();
  await expect(page).toHaveURL(/\/juego\/hades/);
  expect(popups).toBe(0);
});
