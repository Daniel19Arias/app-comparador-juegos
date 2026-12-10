import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

const FAVS = JSON.stringify([{ key: 'hades', title: 'Hades' }, { key: 'celeste', title: 'Celeste' }]);

test('iPhone: favoritos con resumen, cuadrícula y filtro de ofertas', async ({ page }) => {
  await mockBackend(page);
  await page.addInitScript((f) => localStorage.setItem('favorites.v1', f), FAVS);
  await page.goto('/?ios=1&fav=1');
  await expect(page.getByLabel('Juegos: 2')).toBeVisible();
  await page.getByRole('button', { name: 'Ver en cuadrícula' }).click();
  await expect(page.getByRole('link', { name: /^Hades\./ })).toBeVisible();
  await page.getByRole('button', { name: /^Oferta, / }).click();
  await expect(page.getByRole('link', { name: /^Hades\./ })).toBeVisible();
});

test('iPhone: importar desde Epic pega títulos, los previsualiza y los añade a favoritos', async ({ page }) => {
  await mockBackend(page);
  await page.addInitScript((f) => localStorage.setItem('favorites.v1', f), FAVS);
  await page.goto('/?ios=1&fav=1');
  await page.getByRole('button', { name: 'Importar desde Epic' }).click();
  await page.getByLabel('Lista de títulos pegada').fill('1. Control\n- Alan Wake 2\ncontrol');
  await expect(page.getByLabel('2 títulos detectados')).toBeVisible();
  await page.getByRole('button', { name: 'Importar 2 juegos' }).click();
  await expect(page.getByText('Añadidos 2 juegos nuevos a favoritos.')).toBeVisible();
  await expect(page.getByLabel('Juegos: 4')).toBeVisible();
});

test('iPhone: importar la biblioteca de GOG marca «Ya lo tengo»', async ({ page }) => {
  await mockBackend(page);
  await page.addInitScript((f) => localStorage.setItem('favorites.v1', f), FAVS);
  await page.goto('/?ios=1&fav=1');
  await page.getByRole('button', { name: 'Importar desde GOG' }).click();
  await page.getByRole('radio', { name: 'Biblioteca' }).click();
  await page.getByLabel('Lista de títulos pegada').fill('Hades');
  await page.getByRole('button', { name: 'Importar 1 juegos' }).click();
  await expect(page.getByText(/Marcados 1 juegos nuevos/)).toBeVisible();
});
