import { expect, test } from '@playwright/test';
import { mockBackend } from './helpers';

test.describe('pantalla de juego', () => {
  // Regresión: query-string 10 hacía que cualquier ruta distinta de la raíz diera "stringify is not a function".
  test('una ruta directa /juego/hades carga ofertas y botón de tienda', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await mockBackend(page);
    await page.goto('/juego/hades');
    await expect(page.getByRole('heading', { name: 'Hades' })).toBeVisible();
    await expect(page.getByText('Mejor precio')).toBeVisible();
    await expect(page.getByText('Tienda oficial').first()).toBeVisible();
    await expect(page.getByText(/-50%/).first()).toBeVisible(); // GOG: 24,99 -> 12,49
    await expect(page.getByRole('link', { name: /Ir a GOG/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /GOG, tienda oficial, mejor precio/ })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('la ficha muestra el tráiler de Steam cuando existe', async ({ page }) => {
    await mockBackend(page, { trailer: true });
    await page.goto('/juego/hades');
    await expect(page.getByRole('heading', { name: 'Tráiler' })).toBeVisible();
    const video = page.getByLabel('Tráiler de Hades');
    await expect(video).toBeVisible();
    await expect(video.locator('source')).toHaveAttribute('src', 'https://video.cloudflare.steamstatic.com/t_480.mp4');
    await expect(video).toHaveAttribute('poster', 'https://cdn.cloudflare.steamstatic.com/t.jpg');
  });

  test('sin tráiler la ficha no muestra la sección', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/juego/hades');
    await expect(page.getByRole('heading', { name: 'Dónde comprarlo' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tráiler' })).toHaveCount(0);
  });

  test('«Mínimo histórico» solo sale si el precio vivo iguala el mínimo registrado', async ({ page }) => {
    const h = (price: number, d: number) => ({ game_title: 'Hades', store: 'gog', currency: 'EUR', price, valid_from: new Date(Date.UTC(2026, 0, d)).toISOString() });
    await mockBackend(page, { history: [h(24.99, 1), h(12.49, 5)] });
    await page.goto('/juego/hades');
    await expect(page.getByText('Mínimo histórico', { exact: true })).toBeVisible();
    await expect(page.getByText(/Nunca ha estado más barato/)).toBeVisible();
    await expect(page.getByLabel(/Historial del mejor precio/)).toBeVisible();
    await mockBackend(page, { history: [h(24.99, 1), h(9.99, 3), h(12.49, 5)] });
    await page.goto('/juego/hades');
    await expect(page.getByText('Dónde comprarlo')).toBeVisible();
    await expect(page.getByText(/Mínimo registrado/)).toBeVisible();
    await expect(page.getByText(/mínimo histórico/i)).toHaveCount(0);
  });

  test('la ficha resume cuántas veces ha bajado y los mínimos por periodo', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00Z'));
    const h = (price: number, month: number, d: number) => ({ game_title: 'Hades', store: 'gog', currency: 'EUR', price, valid_from: new Date(Date.UTC(2025, month, d)).toISOString() });
    // 24,99 (ene 2025, fuera del año) -> 14,99 (feb 2026) -> 19,99 (jun) -> 12,49 (oct): dos bajadas dentro del año
    const g = (price: number, month: number, d: number) => ({ game_title: 'Hades', store: 'gog', currency: 'EUR', price, valid_from: new Date(Date.UTC(2026, month, d)).toISOString() });
    await mockBackend(page, { history: [h(24.99, 0, 1), g(14.99, 1, 1), g(19.99, 5, 1), g(12.49, 9, 1)] });
    await page.goto('/juego/hades');
    await expect(page.getByText(/Último año: mínimo de 12,49/)).toBeVisible();
    await expect(page.getByText(/Últimos 3 meses: mínimo de 12,49/)).toBeVisible();
    await expect(page.getByText(/Ha bajado 2 veces; en oferta suele quedar en 13,74/)).toBeVisible(); // mediana de 14,99 y 12,49
  });

  test('la tarjeta de búsqueda ya muestra «Mínimo histórico» sin abrir el historial', async ({ page }) => {
    const h = (price: number, d: number) => ({ game_title: 'Hades', store: 'gog', currency: 'EUR', price, valid_from: new Date(Date.UTC(2026, 0, d)).toISOString() });
    await mockBackend(page, { history: [h(24.99, 1), h(12.49, 5)] });
    await page.goto('/');
    await page.getByLabel('Buscar juego').fill('hades');
    await expect(page.getByText('Mínimo histórico', { exact: true })).toBeVisible();
  });

  test('desde la búsqueda se llega a la pantalla de juego con «Ver historial»', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');
    await page.getByLabel('Buscar juego').fill('hades');
    await page.getByRole('link', { name: 'Ver historial de precios de Hades' }).click();
    await expect(page).toHaveURL(/\/juego\/hades$/);
    await expect(page.getByText('Dónde comprarlo')).toBeVisible();
  });

  test('si las tiendas fallan, hay mensaje y se puede volver a buscar', async ({ page }) => {
    await mockBackend(page, { stores: 'fail' });
    await page.goto('/juego/hades');
    await expect(page.getByText(/No hemos podido cargar este juego/)).toBeVisible();
    await page.getByRole('button', { name: 'Volver a buscar' }).click();
    await expect(page.getByLabel('Buscar juego')).toBeVisible();
  });

  test('sin historial se puede pedir seguimiento y queda recordado tras recargar', async ({ page }) => {
    await mockBackend(page, { history: [] });
    await page.goto('/juego/hades');
    await page.getByRole('button', { name: /Seguir el precio de Hades/ }).click();
    await expect(page.getByText(/Pedido\. Empezaremos a guardar su historial/)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/Pedido\. Empezaremos a guardar su historial/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Seguir el precio de Hades/ })).toHaveCount(0);
  });
});

test('«Compartir» copia el enlace directo cuando el navegador no tiene hoja de compartir', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await mockBackend(page);
  await page.goto('/juego/hades');
  await page.getByRole('button', { name: 'Compartir Hades' }).click();
  await expect(page.getByText('Enlace copiado.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('http://localhost:4173/juego/hades');
});
