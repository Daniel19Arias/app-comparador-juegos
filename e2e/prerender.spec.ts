import { expect, test } from '@playwright/test';
import { mockBackend } from './helpers';

// Exportación estática: cada juego seguido tiene su HTML con título, descripción, canónica y titular SIN ejecutar JavaScript.
test.describe('prerenderizado', () => {
  test('la ficha de un juego seguido trae su metadato y su titular en el HTML', async ({ request }) => {
    const html = await (await request.get('/juego/hades')).text();
    expect(html).toContain('<title data-rh="true">Hades | Gangazo</title>');
    expect(html).toContain('rel="canonical" href="https://app-comparador-juegos.vercel.app/juego/hades"');
    expect(html).toMatch(/<h1[^>]*>Hades<\/h1>/);
    expect(html).toContain('name="description"');
  });

  test('las páginas de tienda y de método traen su titular en el HTML', async ({ request }) => {
    const steam = await (await request.get('/tienda/steam')).text();
    expect(steam).toContain('<title data-rh="true">Ofertas de videojuegos en Steam | Gangazo</title>');
    expect(steam).toMatch(/<h1[^>]*>Ofertas en Steam<\/h1>/);
    const metodo = await (await request.get('/metodo')).text();
    expect(metodo).toMatch(/<h1[^>]*>Cómo comprobamos los precios<\/h1>/);
    const gratis = await (await request.get('/gratis')).text();
    expect(gratis).toMatch(/<h1[^>]*>Juegos gratis y cómo canjearlos<\/h1>/);
    const rebajas = await (await request.get('/rebajas')).text();
    expect(rebajas).toMatch(/<h1[^>]*>Rebajas de videojuegos<\/h1>/);
    expect((await request.get('/tienda/no-existe')).status()).toBe(404);
  });

  test('un juego que no está en la lista cae a la plantilla (200) y una ruta inexistente da 404', async ({ request }) => {
    expect((await request.get('/juego/un-juego-que-no-esta-en-la-lista-xyz')).status()).toBe(200);
    expect((await request.get('/esto-no-existe')).status()).toBe(404);
  });

  test('el inicio trae título, canónica y datos estructurados en el HTML', async ({ request }) => {
    const html = await (await request.get('/')).text();
    expect(html).toContain('<title data-rh="true">Gangazo: compara precios');
    expect(html).toContain('rel="canonical" href="https://app-comparador-juegos.vercel.app/"');
    expect(html).toContain('"@type":"SearchAction"');
    expect(html).toContain('rel="manifest"');
  });

  for (const ruta of ['/', '/juego/hades', '/novedades', '/juego/un-juego-que-no-esta-en-la-lista-xyz']) {
    test(`hidrata ${ruta} sin errores de React ni de consola`, async ({ page }) => {
      const errores: string[] = [];
      page.on('pageerror', (e) => errores.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errores.push(m.text()); });
      await mockBackend(page, {});
      await page.goto(ruta);
      await page.waitForTimeout(2500);
      expect(errores).toEqual([]);
    });
  }
});
