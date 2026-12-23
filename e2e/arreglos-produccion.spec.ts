import { test, expect } from '@playwright/test';
import { mockBackend, FREE_GAME } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

test('/gratis e inicio: mientras carga dice «Comprobando…» y NUNCA «no hay gratis»', async ({ page }) => {
  await mockBackend(page);
  let release: () => void = () => {};
  const gate = new Promise<void>((r) => { release = r; });
  await page.route('**/rest/v1/current_free_games*', async (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    await gate;
    return r.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: JSON.stringify([FREE_GAME]) });
  });
  await page.goto('/gratis?ios=1&nointro=1');
  await expect(page.getByText('Comprobando el gratis de hoy…')).toBeVisible();
  await expect(page.getByText(/no tenemos ningún juego gratis/)).toHaveCount(0);
  await page.goto('/?ios=1&nointro=1');
  await expect(page.getByText('Comprobando el gratis de hoy…')).toBeVisible();
  release();
  await expect(page.getByLabel('Gratis hoy').getByText('Mark of the Deep').first()).toBeVisible();
});

test('/gratis: si la consulta falla, lo dice y ofrece reintentar (no afirma que no hay)', async ({ page }) => {
  await mockBackend(page);
  await page.route('**/rest/v1/current_free_games*', (r) => r.fulfill({ status: 500, headers: CORS, body: 'x' }));
  await page.goto('/gratis?ios=1&nointro=1');
  await expect(page.getByText('No hemos podido comprobar el gratis de hoy.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
  await expect(page.getByText(/no tenemos ningún juego gratis/)).toHaveCount(0);
});

test('el enlace «Instalar la app» lleva a /instalar, con pasos por plataforma', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/?ios=1&nointro=1');
  await page.getByRole('link', { name: 'Instalar la app para Android y iPhone' }).click();
  await expect(page).toHaveURL(/\/instalar/);
  await expect(page.getByRole('heading', { name: 'iPhone y iPad' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Descargar la app para Android' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Descargar la app para iPhone' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Código y descargas en GitHub' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('ofertas: el mismo juego en varias tiendas sale una sola vez', async ({ page }) => {
  const deal = (store: string) => ({ country: 'ES', currency: 'EUR', discount_pct: 80, game_title: 'CONTROL Ultimate Edition', image_url: null, last_seen_at: new Date().toISOString(), price: 5.99, regular_price: 29.99, store, url: `https://x.test/${store}` });
  await mockBackend(page, { deals: [deal('steam'), deal('xbox'), deal('playstation')] });
  await page.goto('/ofertas?ios=1&nointro=1');
  await expect(page.getByRole('link', { name: /^CONTROL Ultimate Edition\./ })).toHaveCount(1);
  await expect(page.getByText('Steam · también en Xbox y PlayStation')).toBeVisible();
});

test('ofertas: plataformas y ediciones salen en una tarjeta y la ficha conserva cada versión', async ({ page }) => {
  const deal = (store: string, t: string, price: number) => ({ country: 'ES', currency: 'EUR', discount_pct: 90, game_title: t, image_url: null, last_seen_at: new Date().toISOString(), price, regular_price: 59.99, store, url: `https://x.test/${store}/${price}` });
  await mockBackend(page, {
    deals: [
      deal('xbox', 'Hades para Xbox One', 3.49),
      deal('xbox', 'Hades para Xbox One y Xbox Series X|S', 3.99),
      deal('gog', 'Hades', 2.99),
      deal('steam', 'Hades - Pack de aspectos', 0.99),
      deal('steam', 'Hades II', 9.99),
    ],
  });
  await page.goto('/ofertas?ios=1&nointro=1');
  // Una tarjeta para las tres variantes y otra para la secuela; el pack de aspectos no es un juego y no sale.
  await expect(page.getByRole('link', { name: /^Hades/ })).toHaveCount(2);
  await expect(page.getByText('GOG · también en Xbox')).toBeVisible();
  await page.getByRole('link', { name: /^Hades\. Mejor precio/ }).click();
  await expect(page).toHaveURL(/\/juego\/hades/);
  await expect(page.getByText('Otras versiones en oferta')).toBeVisible();
  await expect(page.getByRole('link', { name: /^Hades para Xbox One\./ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Hades para Xbox One y Xbox Series/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Hades II\..*Abre la tienda/ })).toHaveCount(0);
});
