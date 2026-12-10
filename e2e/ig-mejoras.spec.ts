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
