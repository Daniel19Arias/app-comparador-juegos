import { expect, test } from '@playwright/test';
import { mockBackend } from './helpers';

test('la ficha muestra la oferta de Nintendo eShop junto a las demás', async ({ page }) => {
  await mockBackend(page, { nintendo: true });
  await page.goto('/juego/hades');
  await expect(page.getByRole('heading', { name: 'Hades' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Nintendo, tienda oficial, 24,99 euros/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ir a GOG/ })).toBeVisible();
});

test('con el filtro «Consola», Hades sigue apareciendo gracias a Nintendo', async ({ page }) => {
  await mockBackend(page, { nintendo: true });
  await page.goto('/');
  await page.getByLabel('Buscar juego').fill('hades');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: /Hades/ }).first()).toBeVisible();
  await page.getByRole('radio', { name: 'Consola' }).click();
  await expect(page.getByRole('link', { name: /Hades/ }).first()).toBeVisible();
  await expect(page.getByText('Nintendo').first()).toBeVisible();
});
