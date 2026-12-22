import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 412, height: 892 } });

test('Android: barra de navegación Material y filas de app', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/?android=1');
  await expect(page.getByRole('tablist')).toBeVisible();
  for (const t of ['Inicio', 'Favoritos', 'Novedades', 'Ajustes']) await expect(page.getByRole('tab', { name: t })).toBeVisible();
  await page.getByRole('tab', { name: 'Ajustes' }).click();
  await expect(page).toHaveURL(/ajustes/);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('Android y iOS no se mezclan: pedir uno quita el otro', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/?android=1');
  await expect(page.getByRole('tablist')).toBeVisible();
  await page.goto('/?ios=1');
  await expect(page.getByRole('tablist')).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Favoritos' })).toBeVisible();
});

test('Android: el inicio es una lista de secciones y todas llegan al hacer scroll', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/?android=1');
  await expect(page.getByRole('heading', { name: 'Más vendidos' })).toBeVisible();
  // El pie «Precios orientativos» es la última sección: solo existe si la lista llegó hasta abajo.
  const footer = page.getByText('Precios orientativos. Al comprar, manda el precio de la tienda.');
  for (let i = 0; i < 25 && !(await footer.count()); i++) {
    await page.mouse.move(200, 500);
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(150);
  }
  await expect(footer).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
