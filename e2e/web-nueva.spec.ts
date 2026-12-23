import { test, expect, type Page } from '@playwright/test';
import { FREE_GAME, mockBackend, hasNoHorizontalOverflow } from './helpers';

const deal = (i: number) => ({ game_title: i === 0 ? 'Hades' : `Juego ${i}`, store: i % 2 ? 'gog' : 'steam', url: `https://x/${i}`, image_url: null, price: 5 + i, currency: 'EUR', regular_price: 30, discount_pct: 50 + i, updated_at: new Date().toISOString() });
const DEALS = Array.from({ length: 8 }, (_, i) => deal(i));
const PAGES = ['/', '/?q=hades', '/?fav=1', '/ofertas', '/juego/hades', '/gratis', '/rebajas', '/novedades', '/juegos', '/tienda/steam', '/metodo', '/instalar', '/legal', '/ajustes'];
const web = (path: string) => `${path}${path.includes('?') ? '&' : '?'}web=1`;

/** Lo que se ve: una sola página con un titular y ningún «enlace» que no sea un enlace de verdad. */
async function check(page: Page, path: string) {
  await page.goto(web(path));
  const main = page.locator('main.page:visible');
  await expect(main, path).toHaveCount(1);
  await expect(page.locator('h1:visible'), path).toHaveCount(1);
  // Ajustes reutiliza la pantalla de la app (sus filas son controles de React Native, con teclado, no enlaces HTML).
  if (path !== '/ajustes') expect(await page.locator('main.page:visible [role=link]:not(a)').count(), path).toBe(0);
  expect(await hasNoHorizontalOverflow(page), path).toBe(true);
}

for (const width of [320, 1440]) {
  test(`web: cada página tiene un titular y no se desborda a ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 800 });
    await mockBackend(page, { deals: DEALS, free: [FREE_GAME] });
    for (const path of PAGES) await check(page, path);
    expect(errors).toEqual([]);
  });
}

test('web: del buscador a la ficha y vuelta', async ({ page }) => {
  await mockBackend(page, { deals: DEALS });
  await page.goto(web('/'));
  await page.getByRole('combobox', { name: 'Buscar un juego' }).first().fill('hades');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: /Resultados para/ })).toBeVisible();
  await page.locator('main.page:visible').getByRole('link', { name: 'Hades', exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Hades' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Dónde comprarlo/ })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: /Resultados para/ })).toBeVisible();
});

test('web: guardar un juego lo lleva a Favoritos', async ({ page }) => {
  await mockBackend(page, { deals: DEALS });
  await page.goto(web('/juego/hades'));
  const save = page.getByRole('button', { name: /Guardar .* en favoritos/ });
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('navigation', { name: 'Principal' }).waitFor();
  await page.getByRole('link', { name: 'Favoritos', exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Favoritos' })).toBeVisible();
  await expect(page.locator('main.page:visible').getByRole('link', { name: /Hades/ }).first()).toBeVisible();
});

test('web: los filtros de ofertas no se arrastran a otra página de ofertas', async ({ page }) => {
  await mockBackend(page, { deals: DEALS });
  await page.goto(web('/ofertas?max=5'));
  await expect(page.getByRole('combobox', { name: 'Precio máximo' })).toHaveValue('5');
  await page.locator('main.page:visible').locator('footer').getByRole('link', { name: 'GOG' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ofertas de GOG' })).toBeVisible();
  await expect(page.locator('main.page:visible').getByRole('combobox', { name: 'Precio máximo' })).toHaveValue('');
});

test('web: el juego gratis se puede añadir al calendario antes de que acabe', async ({ page }) => {
  await mockBackend(page, { free: [FREE_GAME] });
  await page.goto(web('/gratis'));
  const file = page.waitForEvent('download');
  await page.getByRole('button', { name: /Añadir al calendario un aviso antes de que acabe/ }).first().click();
  expect((await file).suggestedFilename()).toBe('gangazo-recordatorio.ics');
});

test('web: con muchos favoritos se puede pedir el precio de todos', async ({ page }) => {
  await mockBackend(page);
  await page.addInitScript(() => localStorage.setItem('favorites.v1', JSON.stringify(Array.from({ length: 10 }, (_, i) => ({ key: `juego ${i}`, title: `Juego ${i}`, addedAt: i })))));
  await page.goto(web('/?fav=1'));
  await page.getByRole('button', { name: 'Consultar el precio de los otros 2' }).click();
  await expect(page.getByRole('button', { name: /Consultar el precio/ })).toHaveCount(0);
});

for (const style of ['web', 'ios']) {
  test(`ficha (${style}): una tienda que no contesta no deja la página en blanco`, async ({ page }) => {
    await mockBackend(page, { gogHangs: true });
    await page.goto(`/juego/hades?${style}=1&nointro=1`);
    // Con lo que hay se abre a los 2 s, diciendo que aún puede cambiar; al darla por perdida (8 s) se dice cuál falta.
    await expect(page.getByText('De momento, el mejor precio está en Steam')).toBeVisible({ timeout: 6000 });
    await expect(page.getByText('17,49 €').first()).toBeVisible();
    await expect(page.getByText('Mejor precio en Steam').first()).toBeVisible({ timeout: 9000 });
    await expect(page.getByText('De momento, el mejor precio está en Steam')).toHaveCount(0);
  });
}

test('web: la tarjeta de rebajas de Steam no estruja su título en el móvil', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.clock.setFixedTime(new Date('2026-12-23T18:00:00Z'));
  await mockBackend(page, { deals: DEALS });
  await page.goto('/?web=1');
  const title = page.getByRole('region', { name: 'Rebajas de Steam' }).getByText('Rebajas de invierno de Steam');
  expect((await title.boundingBox())!.height).toBeLessThan(45); // dos líneas como mucho
});
