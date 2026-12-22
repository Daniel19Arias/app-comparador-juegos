import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

/** La guía ya no se abre sola: se pide desde Ajustes. */
async function openGuide(page: import('@playwright/test').Page) {
  await page.goto('/ajustes?ios=1&nointro=1');
  await page.getByRole('link', { name: 'Ver la guía de bienvenida' }).click();
}

async function toLast(page: import('@playwright/test').Page) {
  for (let i = 0; i < 6; i++) {
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await page.waitForTimeout(450);
  }
}

test('guía de bienvenida: enseña los apartados y al final ofrece iniciar sesión explicando por qué', async ({ page }) => {
  await mockBackend(page, { firstVisit: true });
  await openGuide(page);
  await expect(page.getByRole('heading', { name: 'Compara al instante' })).toBeVisible();
  await expect(page.getByText('1 de 7')).toBeVisible();
  await toLast(page);
  await expect(page.getByRole('heading', { name: '¿Quieres iniciar sesión?' })).toBeVisible();
  await expect(page.getByText(/en todos tus dispositivos/)).toBeVisible();
  await expect(page.getByText(/no pierdes nada/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Iniciar sesión o crear cuenta' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Ahora no/ })).toBeVisible();
});

test('guía: «Ahora no» la cierra y no vuelve a salir', async ({ page }) => {
  await mockBackend(page, { firstVisit: true });
  await openGuide(page);
  await toLast(page);
  await page.getByRole('button', { name: /Ahora no/ }).click();
  await expect(page.getByRole('heading', { name: '¿Quieres iniciar sesión?' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Compara al instante' })).toHaveCount(0);
  await expect(page.getByText('1 de 7')).toHaveCount(0);
});

test('guía: «Iniciar sesión» la cierra y abre la pantalla de cuenta', async ({ page }) => {
  await mockBackend(page, { firstVisit: true });
  await openGuide(page);
  await toLast(page);
  await page.getByRole('button', { name: 'Iniciar sesión o crear cuenta' }).click();
  await expect(page).toHaveURL(/\/cuenta/);
});

test('guía: «Saltar» la cierra desde cualquier página', async ({ page }) => {
  await mockBackend(page, { firstVisit: true });
  await openGuide(page);
  await page.getByRole('button', { name: 'Saltar la bienvenida' }).click();
  await expect(page.getByRole('heading', { name: 'Compara al instante' })).toHaveCount(0);
});

test('guía: las demos se pueden tocar (comparar tiendas y guardar un favorito con aviso)', async ({ page }) => {
  await mockBackend(page, { firstVisit: true });
  await openGuide(page);
  await page.getByRole('button', { name: /^Steam, 17,49/ }).click();
  await expect(page.getByText(/Steam cuesta más que GOG/)).toBeVisible();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: 'Añadir a favoritos' }).click();
  await expect(page.getByText(/elige cuándo/)).toBeVisible();
  await page.getByRole('radio', { name: 'si baja de 9,99 €' }).click();
  await expect(page.getByText(/te avisaremos si baja de 9,99 €/)).toBeVisible();
});

test('guía: a 320 px no desborda y se ve entera', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mockBackend(page, { firstVisit: true });
  await openGuide(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await expect(page.getByRole('button', { name: 'Siguiente' })).toBeVisible();
});

test('primera visita: la guía NO tapa la pantalla; el inicio se ve al instante', async ({ page }) => {
  await mockBackend(page, { firstVisit: true });
  await page.goto('/?ios=1&nointro=1');
  await expect(page.getByRole('heading', { name: 'Compara precios y caza el gratis de hoy' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver gratis de hoy' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Buscar mi juego' })).toBeVisible();
  await expect(page.getByText('1 de 7')).toHaveCount(0);
});
