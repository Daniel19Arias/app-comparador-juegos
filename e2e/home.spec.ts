import { expect, test } from '@playwright/test';
import { FREE_GAME, hasNoHorizontalOverflow, mockBackend } from './helpers';

test.describe('inicio', () => {
  test('muestra el buscador, juegos gratis y el acceso a Novedades', async ({ page }) => {
    await mockBackend(page, { free: [FREE_GAME] });
    await page.goto('/');
    await expect(page.getByLabel('Buscar juego')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gratis esta semana' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Mark of the Deep/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Novedades y próximos lanzamientos' })).toBeVisible();
  });

  // Regresión: la cabecera se desbordaba por la derecha en móvil al añadir el botón Novedades, y entre
  // 640 y ~800 px el buscador se quedaba casi sin ancho. Se prueba también con una fuente más ancha, que
  // es la que hay en la CI cuando Google Fonts no carga (y en equipos sin las fuentes de la web).
  const WIDTHS = [320, 390, 639, 640, 700, 760, 799, 800, 820, 900, 959, 960, 1100];
  // Mínimo para poder escribir en la cabecera, también con fuentes de reserva anchas.
  const MIN_SEARCH_WIDTH = 110;
  for (const font of ['por defecto', 'DejaVu Sans']) {
    for (const width of WIDTHS) {
      test(`cabecera usable a ${width} px (${font})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await mockBackend(page, { free: [FREE_GAME] });
        await page.goto('/');
        await expect(page.getByLabel('Buscar juego')).toBeAttached();
        if (font !== 'por defecto') await page.addStyleTag({ content: `*{font-family:'${font}',sans-serif !important}` });
        expect(await hasNoHorizontalOverflow(page)).toBe(true);
        const box = await page.getByLabel('Buscar juego').boundingBox();
        expect(box?.width ?? 0).toBeGreaterThanOrEqual(MIN_SEARCH_WIDTH);
        // Siempre hay un acceso a Novedades, en la cabecera o sobre el contenido.
        await expect(page.getByRole('link', { name: 'Novedades y próximos lanzamientos' })).toBeVisible();
      });
    }
  }
});
