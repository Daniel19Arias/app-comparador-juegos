import { expect, test } from '@playwright/test';
import { mockBackend } from './helpers';

// Web estática (`output: "static"`): cada ruta y la ficha de cada juego seguido tienen su HTML con metadatos propios.
test.describe('SEO de la web estática', () => {
  test('la ficha prerenderizada trae título, canonical y Open Graph en el HTML (sin JS)', async ({ request }) => {
    const html = await (await request.get('/juego/the%20witcher%203%20wild%20hunt')).text();
    expect(html).toContain('<title>The Witcher 3: Wild Hunt | Comparador de Juegos</title>');
    expect(html).toContain('<link rel="canonical" href="https://app-comparador-juegos.vercel.app/juego/the%20witcher%203%20wild%20hunt"/>');
    expect(html).toContain('<meta property="og:title" content="The Witcher 3: Wild Hunt | Comparador de Juegos"/>');
    expect(html).toContain('<meta property="og:image" content="https://app-comparador-juegos.vercel.app/og.png"/>');
    expect(html.match(/<title>/g)).toHaveLength(1);
  });

  test('cada página fija tiene su título y canonical; Ajustes no se indexa', async ({ request }) => {
    const novedades = await (await request.get('/novedades')).text();
    expect(novedades).toContain('<title>Novedades: recién salidos y próximos lanzamientos | Comparador de Juegos</title>');
    expect(novedades).toContain('href="https://app-comparador-juegos.vercel.app/novedades"');
    const ajustes = await (await request.get('/ajustes')).text();
    expect(ajustes).toContain('<meta name="robots" content="noindex"/>');
  });

  test('una ficha no prerenderizada usa la plantilla (sin canonical) y la app la pinta', async ({ page, request }) => {
    const res = await request.get('/juego/juego%20que%20no%20esta%20en%20la%20lista');
    expect(res.status()).toBe(200);
    expect(await res.text()).not.toContain('rel="canonical"');
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await mockBackend(page);
    await page.goto('/juego/juego%20que%20no%20esta%20en%20la%20lista');
    await expect(page.getByRole('button', { name: 'Volver a la búsqueda' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('una ruta inexistente responde 404 y no se indexa', async ({ request }) => {
    const res = await request.get('/esto/no/existe');
    expect(res.status()).toBe(404);
    expect(await res.text()).toContain('<meta name="robots" content="noindex"/>');
  });
});
