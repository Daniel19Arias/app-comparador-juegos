import { test, expect } from '@playwright/test';
import { mockBackend, hasNoHorizontalOverflow } from './helpers';

const deal = (i: number) => ({ game_title: `Juego ${i}`, store: i % 2 ? 'gog' : 'steam', url: `https://x/${i}`, image_url: null, price: 5 + i, currency: 'EUR', regular_price: 30, discount_pct: 50 + i, updated_at: new Date().toISOString() });
const PAGES = ['/?nointro=1', '/novedades?nointro=1', '/ajustes?nointro=1', '/?fav=1&nointro=1', '/juego/hades?nointro=1', '/ofertas?nointro=1'];

for (const width of [320, 375, 768, 1100, 1600]) {
  test(`estilo app: sin desbordamiento horizontal a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await mockBackend(page, { deals: Array.from({ length: 8 }, (_, i) => deal(i)) });
    for (const path of PAGES) {
      await page.goto(path + (path.includes('?') ? '&' : '?') + 'ios=1');
      await page.waitForTimeout(500);
      expect(await hasNoHorizontalOverflow(page), `${path} a ${width}px`).toBe(true);
    }
  });
}

test('estilo app: el contenido es una columna centrada de 880 px como máximo en ordenador', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 800 });
  await mockBackend(page);
  await page.goto('/?ios=1&nointro=1');
  await page.getByLabel('Buscar juego').fill('hades');
  await page.keyboard.press('Enter');
  const row = page.getByRole('link', { name: /^Hades\./ }).first();
  await expect(row).toBeVisible();
  const box = await row.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(880);
  expect(box!.x).toBeGreaterThan(300);
});

test('estilo app: a 320px el título de un resultado no se parte por la mitad', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await mockBackend(page);
  await page.goto('/?ios=1&nointro=1');
  await page.getByLabel('Buscar juego').fill('hades');
  await page.keyboard.press('Enter');
  const title = page.getByRole('link', { name: /^Hades\./ }).first().getByText('Hades', { exact: true }).last();
  await expect(title).toBeVisible();
  expect((await title.boundingBox())!.height).toBeLessThan(26); // una sola línea
});
