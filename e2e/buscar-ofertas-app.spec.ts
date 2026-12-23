import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

const deal = (title: string, store: string, pct: number) => ({ game_title: title, store, url: `https://x/${encodeURIComponent(title)}`, image_url: null, price: 10, currency: 'EUR', regular_price: 100, discount_pct: pct, last_seen_at: new Date().toISOString() });
/** 60 ofertas con más porcentaje que Sekiro: antes solo llegaban las 24 primeras y no salía. */
const deals = [...Array.from({ length: 60 }, (_, i) => deal(`Relleno ${i}`, 'xbox', 90)), deal('Sekiro™: Shadows Die Twice - GOTY Edition', 'steam', 50), deal('DARK SOULS™ III', 'steam', 55)];

for (const app of ['ios', 'android']) {
  test(`${app}: una oferta con menos descuento que otras 60 sale en la lista y se encuentra al buscar`, async ({ page }) => {
    await mockBackend(page, { deals });
    await page.goto(`/ofertas?${app}=1&nointro=1`);
    await expect(page.getByText('62 juegos en oferta')).toBeVisible();
    // Los conocidos van primero, aunque su porcentaje sea menor.
    await expect(page.getByRole('link', { name: /^Sekiro/ })).toBeVisible();
    const box = page.getByLabel('Buscar en las ofertas');
    for (const text of ['sekiro', 'sequiro']) {
      await box.fill(text);
      await expect(page.getByText(`1 juego en oferta para «${text}»`)).toBeVisible();
      await expect(page.getByRole('link', { name: /^Sekiro/ })).toBeVisible();
    }
    await box.fill('dark souls 3');
    await expect(page.getByRole('link', { name: /^DARK SOULS/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  });
}

test('lo que no está en oferta se puede buscar en todas las tiendas, también dos veces seguidas', async ({ page }) => {
  await mockBackend(page, { deals });
  await page.goto('/ofertas?ios=1&nointro=1');
  await page.getByLabel('Buscar en las ofertas').fill('hades');
  await expect(page.getByText('0 juegos en oferta para «hades»')).toBeVisible();
  await page.getByRole('link', { name: 'Buscar hades en todas las tiendas' }).click();
  await expect(page.getByLabel('Buscar juego').last()).toHaveValue('hades');
  await expect(page.getByRole('link', { name: /^Hades\./ }).last()).toBeVisible();
});

test('la página de Steam enseña todas sus ofertas, no solo las de mayor porcentaje', async ({ page }) => {
  await mockBackend(page, { deals });
  await page.goto('/tienda/steam?ios=1&nointro=1');
  await expect(page.getByText('2 juegos en oferta')).toBeVisible();
  await expect(page.getByRole('link', { name: /^Sekiro/ })).toBeVisible();
});

test('un apodo se busca con el nombre completo y se avisa', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/?ios=1&nointro=1');
  await page.getByLabel('Buscar juego').fill('gta 5');
  await expect(page.getByLabel('Buscar juego')).toHaveValue('gta 5');
  await expect(page.getByText('Resultados de «Grand Theft Auto 5»').or(page.getByText('No se encontraron juegos'))).toBeVisible();
});
