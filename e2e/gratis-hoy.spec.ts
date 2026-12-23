import { test, expect } from '@playwright/test';
import { mockBackend, FREE_GAME } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

const deal = (seen: string) => ({
  country: 'ES', currency: 'EUR', discount_pct: 60, game_title: 'Hades', image_url: null, last_seen_at: seen,
  price: 9.99, regular_price: 24.99, store: 'gog', url: 'https://www.gog.com/game/hades',
});

test('inicio: titular claro, dos botones y «Gratis hoy» arriba con fecha real, canjear y compartir', async ({ page }) => {
  await mockBackend(page, { free: [FREE_GAME], deals: [deal(new Date(Date.now() - 3600_000).toISOString())] });
  await page.goto('/?ios=1&nointro=1');
  await expect(page.getByRole('heading', { name: 'Compara precios y caza el gratis de hoy' })).toBeVisible();
  const free = page.getByLabel('Gratis hoy');
  await expect(free.getByText('Mark of the Deep').last()).toBeVisible();
  await expect(free.getByText(/Termina (hoy|mañana) a las \d\d:\d\d/)).toBeVisible();
  await expect(free.getByRole('link', { name: 'Canjear Mark of the Deep gratis en Epic Games' })).toBeVisible();
  await expect(free.getByRole('link', { name: /por WhatsApp/ })).toBeVisible();
  await expect(free.getByRole('link', { name: /por Telegram/ })).toBeVisible();
  // El sello sale de la última revisión real de precios.
  await expect(page.getByText(/Ofertas revisadas (hoy|ayer) a las \d\d:\d\d/)).toBeVisible();
  // Descarga de la app visible en web.
  await expect(page.getByRole('link', { name: 'Instalar la app para Android y iPhone' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('inicio: sin dato de revisión no hay sello y sin gratis no hay bloque «Gratis hoy»', async ({ page }) => {
  await mockBackend(page, { free: [], deals: [{ ...deal('x'), last_seen_at: undefined }] });
  await page.goto('/?ios=1&nointro=1');
  await expect(page.getByRole('heading', { name: 'Compara precios y caza el gratis de hoy' })).toBeVisible();
  await expect(page.getByText(/Ofertas revisadas/)).toHaveCount(0);
  await expect(page.getByLabel('Gratis hoy')).toHaveCount(0);
});

test('«Buscar mi juego» enfoca el buscador y «Ver gratis de hoy» abre /gratis', async ({ page }) => {
  await mockBackend(page, { free: [FREE_GAME] });
  await page.goto('/?ios=1&nointro=1');
  await page.getByRole('button', { name: 'Buscar mi juego' }).click();
  await expect(page.getByLabel('Buscar juego')).toBeFocused();
  await page.getByRole('button', { name: 'Ver gratis de hoy' }).click();
  await expect(page).toHaveURL(/\/gratis/);
  await expect(page.getByLabel('Gratis ahora en Epic').getByText('Mark of the Deep').last()).toBeVisible();
  await expect(page.getByText('Solo si eres miembro de Prime: sin suscripción no son gratis.')).toBeVisible();
});

test('/gratis sin juego de Epic vigente: lo dice en vez de quedarse vacío', async ({ page }) => {
  await mockBackend(page, { free: [] });
  await page.goto('/gratis?ios=1&nointro=1');
  await expect(page.getByText(/no tenemos ningún juego gratis de Epic Games vigente/)).toBeVisible();
});

test('Ajustes: enlace a la descarga de la app y a la guía', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/ajustes?ios=1&nointro=1');
  await expect(page.getByRole('link', { name: 'Instalar la app (Android y iPhone)' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver la guía de bienvenida' })).toBeVisible();
});

test('inicio: acceso a favoritos y avisos sin cuenta; ficha con compartir, preguntas y desde cuándo hay historial', async ({ page }) => {
  await mockBackend(page, { free: [] });
  await page.goto('/?ios=1&nointro=1');
  await expect(page.getByRole('link', { name: 'Ver favoritos y avisos de precio' })).toBeVisible();
  await page.goto('/juego/hades?ios=1&nointro=1');
  await expect(page.getByRole('link', { name: /Compartir Hades por WhatsApp/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Compartir Hades por Telegram/ })).toBeVisible();
  await expect(page.getByText('¿Dónde está más barato Hades?')).toBeVisible();
  await expect(page.getByText('¿Cuál es el precio más bajo de Hades?')).toBeVisible();
  await expect(page.getByText(/Todavía no tenemos historial suficiente/)).toBeVisible();
});

test('«Gratis hoy» y /gratis muestran «Antes 16,99 €» solo cuando el dato existe (y lo comparten)', async ({ page }) => {
  await mockBackend(page, { free: [{ ...FREE_GAME, regular_price: '16.99', currency: 'EUR' }] });
  await page.goto('/?ios=1&nointro=1');
  const free = page.getByLabel('Gratis hoy');
  await expect(free.getByText(/Antes 16,99.*Termina (hoy|mañana) a las \d\d:\d\d/)).toBeVisible();
  await expect(free.getByRole('link', { name: /Compartir Mark of the Deep por WhatsApp/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: '/tmp/gratis-precio.png' });
  await page.goto('/gratis?ios=1&nointro=1');
  await expect(page.getByLabel('Gratis ahora en Epic').getByText(/Antes 16,99/)).toBeVisible();
});

test('sin precio habitual (vista sin las columnas o nulo) no aparece ningún «Antes»', async ({ page }) => {
  await mockBackend(page, { free: [FREE_GAME, { ...FREE_GAME, title: 'Otro', regular_price: null, currency: null }] });
  await page.goto('/?ios=1&nointro=1');
  await expect(page.getByLabel('Gratis hoy').getByText('Mark of the Deep').last()).toBeVisible();
  await expect(page.getByText(/Antes \d/)).toHaveCount(0);
  await page.goto('/gratis?ios=1&nointro=1');
  await expect(page.getByText(/Antes \d/)).toHaveCount(0);
});

test.describe('hora peninsular aunque el navegador esté en UTC', () => {
  test.use({ timezoneId: 'UTC' });
  test('«Termina…» y el sello salen en Europe/Madrid, no en UTC', async ({ page }) => {
    const end = new Date(); end.setUTCDate(end.getUTCDate() + 1); end.setUTCHours(16, 0, 0, 0);
    const hhmm = (d: Date) => new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
    const seen = new Date(Date.now() - 600_000);
    await mockBackend(page, { free: [{ ...FREE_GAME, ends_at: end.toISOString() }], deals: [deal(seen.toISOString())] });
    await page.goto('/?ios=1&nointro=1');
    const free = page.getByLabel('Gratis hoy');
    await expect(free.getByText(new RegExp(`Termina .* a las ${hhmm(end)}$`))).toBeVisible();
    expect(hhmm(end)).not.toBe('16:00'); // en Madrid nunca son las 16:00 UTC
    await expect(page.getByText(new RegExp(`Ofertas revisadas .* a las ${hhmm(seen)}`))).toBeVisible();
  });
});

test('«Buscar mi juego»: el buscador sigue activo aunque la página se mueva justo después', async ({ page }) => {
  await mockBackend(page, { free: [FREE_GAME] });
  await page.goto('/?ios=1&nointro=1');
  await page.getByRole('button', { name: 'Buscar mi juego' }).click();
  const top = await page.getByLabel('Gratis hoy').evaluate((el) => {
    let n = el.parentElement;
    while (n && !(n.scrollHeight > n.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(n).overflowY))) n = n.parentElement;
    n?.scrollBy(0, 60);
    return n?.scrollTop ?? 0;
  });
  expect(top).toBeGreaterThan(0);
  await page.waitForTimeout(300);
  await expect(page.getByLabel('Buscar juego')).toBeFocused();
});
