import { test, expect, type Page } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

const seed = (page: Page, data: Record<string, unknown>) =>
  page.addInitScript((d) => { for (const [k, v] of Object.entries(d)) if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); }, data);

for (const os of ['ios', 'android']) {
  test(`${os}: los resultados empiezan arriba, con los filtros en dos líneas`, async ({ page }) => {
    await mockBackend(page);
    await page.goto(`/?${os}=1&nointro=1&q=hades`);
    const row = page.getByRole('link', { name: /^Hades.*Abre la ficha/ }).first();
    await expect(row).toBeVisible({ timeout: 15000 });
    expect((await row.boundingBox())!.y).toBeLessThan(330);
  });

  test(`${os}: en la ficha, volver y favorito se ven enteros y no los tapa la cabecera`, async ({ page }) => {
    await mockBackend(page);
    await page.goto(`/juego/hades?${os}=1&nointro=1`);
    await page.getByRole('button', { name: 'Añadir a favoritos' }).click();
    await expect(page.getByText('En favoritos')).toBeVisible();
    await page.getByRole('button', { name: 'Volver a la búsqueda' }).click();
    await expect(page).toHaveURL(/\/(\?.*)?$/);
  });

  test(`${os}: avisos y juegos que ya tienes se ven y se quitan desde Ajustes`, async ({ page }) => {
    await mockBackend(page);
    await seed(page, { 'alerts.v1': [{ key: 'celeste', title: 'Celeste', target: 5, currency: 'EUR' }], 'owned.v1': ['hollow knight'] });
    await page.goto(`/ajustes?${os}=1&nointro=1`);
    await page.getByRole('link', { name: 'Avisos: 1' }).click();
    await expect(page.getByRole('link', { name: /Celeste\. Aviso: 5,00/ })).toBeVisible();
    await page.getByRole('button', { name: 'Quitar el aviso de Celeste' }).click();
    await page.getByRole('button', { name: 'Quitar Hollow Knight de los que ya tienes' }).click();
    await expect(page.getByText(/No tienes ninguno/)).toBeVisible();
    await page.getByRole('button', { name: 'Volver', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Avisos: 0' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Los tienes: 0' })).toBeVisible();
  });
}

test('un lanzamiento se sigue desde Novedades y aparece en Favoritos', async ({ page }) => {
  await mockBackend(page, { releases: [{ store: 'steam', url: 'https://store.steampowered.com/app/3', image_url: null, kind: 'upcoming', title: 'Juego Futuro', release_date: '2099-12-10', price: null, currency: null, discount_pct: null }] });
  await page.goto('/novedades?android=1&nointro=1');
  const row = page.getByRole('link', { name: /^Juego Futuro/ });
  await row.getByRole('button', { name: 'Añadir a favoritos' }).click();
  await page.getByRole('tab', { name: 'Favoritos' }).click();
  await expect(page.getByRole('link', { name: /^Juego Futuro/ })).toBeVisible();
});

test('Android: Inicio y Favoritos siguen montados al cambiar de pestaña, y la barra marca la correcta', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/?android=1&nointro=1');
  const hero = page.getByText('Compara precios y caza el gratis de hoy');
  await expect(hero).toBeVisible();
  await hero.evaluate((el) => { (el as HTMLElement).dataset.vivo = '1'; });
  await page.getByRole('tab', { name: 'Favoritos' }).click();
  await expect(page.getByText('Aún no tienes favoritos')).toBeVisible();
  await expect(hero).toBeHidden();
  // Escribir una búsqueda desde Favoritos devuelve la marca a Inicio.
  await page.getByLabel('Buscar juego').fill('h');
  await expect(page.getByRole('tab', { name: 'Inicio' })).toHaveAttribute('aria-selected', 'true');
  // Tocar «Inicio» estando ya en Inicio borra la búsqueda.
  await page.getByRole('tab', { name: 'Inicio' }).click();
  await expect(page.getByLabel('Buscar juego')).toHaveValue('');
  await expect(page.locator('[data-vivo="1"]')).toBeVisible();
});
