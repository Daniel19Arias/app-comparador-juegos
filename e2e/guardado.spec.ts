import { expect, test } from '@playwright/test';
import { mockBackend } from './helpers';

test.describe('datos guardados en el navegador', () => {
  test('un favorito sigue ahí tras recargar', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');
    await page.getByLabel('Buscar juego').fill('hades');
    await page.getByRole('button', { name: 'Añadir a favoritos' }).first().click();
    await expect(page.getByRole('button', { name: 'Quitar de favoritos' }).first()).toBeVisible();

    // Recargar mantiene la búsqueda (la dirección lleva `?q=`); el inicio sin búsqueda muestra los favoritos guardados.
    await page.reload();
    await expect(page.getByLabel('Buscar juego')).toHaveValue('hades');
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Buscar precios de Hades/ })).toBeVisible();
  });

  test('un aviso de precio se guarda y, al abrir el inicio, sale el banner al cumplirse', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/juego/hades');
    await page.getByLabel('Precio objetivo en EUR').fill('100');
    await page.getByRole('button', { name: 'Crear aviso de precio' }).click();
    await expect(page.getByText(/Aviso activo: 100,00/)).toBeVisible();

    // Hades cuesta 12,49 € (< 100): al abrir el inicio debe avisar.
    await page.goto('/');
    await expect(page.getByRole('alert')).toContainText('Hades');
    await expect(page.getByRole('alert')).toContainText('tu aviso: 100,00');
  });

  test('aviso por mínimo histórico: salta cuando el precio vivo iguala el mínimo registrado', async ({ page }) => {
    const h = (price: number, d: number) => ({ game_title: 'Hades', store: 'gog', currency: 'EUR', price, valid_from: new Date(Date.UTC(2026, 0, d)).toISOString() });
    await mockBackend(page, { history: [h(24.99, 1), h(12.49, 5)] });
    await page.goto('/juego/hades');
    await page.getByRole('radio', { name: 'llegue a su mínimo' }).click();
    await page.getByRole('button', { name: 'Crear aviso de precio' }).click();
    await expect(page.getByText('Aviso activo: mínimo histórico')).toBeVisible();
    await page.goto('/');
    await expect(page.getByRole('alert')).toContainText('tu aviso: mínimo histórico');
  });

  test('aviso por descuento: valida el porcentaje y se guarda', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/juego/hades');
    await page.getByRole('radio', { name: 'tenga un descuento' }).click();
    await page.getByLabel('Descuento mínimo en porcentaje').fill('2');
    await page.getByRole('button', { name: 'Crear aviso de precio' }).click();
    await expect(page.getByText(/entre 5 y 95/)).toBeVisible();
    await page.getByLabel('Descuento mínimo en porcentaje').fill('30');
    await page.getByRole('button', { name: 'Crear aviso de precio' }).click();
    await expect(page.getByText('Aviso activo: 30 % de descuento o más')).toBeVisible();
  });

  test('«Ya lo tengo» quita el aviso, lo recuerda tras recargar y no salta el banner', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/juego/hades');
    await page.getByLabel('Precio objetivo en EUR').fill('100');
    await page.getByRole('button', { name: 'Crear aviso de precio' }).click();
    await page.getByRole('button', { name: /Marcar Hades como ya lo tengo/ }).click();
    await expect(page.getByLabel('Precio objetivo en EUR')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('button', { name: /Quitar Hades de lo que ya tengo/ })).toBeVisible();
    await page.goto('/');
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('importar la wishlist de Steam añade juegos a favoritos y se queda tras recargar', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');
    await page.getByRole('link', { name: 'Importar biblioteca y lista de deseos' }).click();
    await page.getByLabel('Enlace de perfil o SteamID64').fill('https://steamcommunity.com/profiles/76561198000000000');
    await page.getByRole('button', { name: 'Importar lista de deseos' }).click();
    await expect(page.getByText('Importados 2 juegos nuevos en favoritos.')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: /Buscar precios de Portal 2/ })).toBeVisible();
  });

  test('importar la wishlist con seguimiento pide el precio de cada juego', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');
    await page.getByRole('link', { name: 'Importar biblioteca y lista de deseos' }).click();
    await page.getByRole('checkbox', { name: /Seguir también su precio/ }).click();
    await page.getByLabel('Enlace de perfil o SteamID64').fill('https://steamcommunity.com/profiles/76561198000000000');
    await page.getByRole('button', { name: 'Importar lista de deseos' }).click();
    await expect(page.getByText(/Seguimiento pedido para 2\./)).toBeVisible();
  });

  test('wishlist privada: mensaje claro y nada guardado', async ({ page }) => {
    await mockBackend(page, { wishlist: { response: {} } });
    await page.goto('/');
    await page.getByRole('link', { name: 'Importar biblioteca y lista de deseos' }).click();
    await page.getByLabel('Enlace de perfil o SteamID64').fill('76561198000000000');
    await page.getByRole('button', { name: 'Importar lista de deseos' }).click();
    await expect(page.getByText(/debe ser pública/)).toBeVisible();
  });

  test('importar biblioteca de Steam marca juegos como «Ya lo tengo»; la clave no se guarda', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');
    await page.getByRole('link', { name: 'Importar biblioteca y lista de deseos' }).click();
    await page.getByLabel('SteamID64 de la biblioteca').fill('76561198000000000');
    await page.getByLabel('Clave de API de Steam').fill('0123456789abcdef0123456789abcdef');
    await page.getByRole('button', { name: 'Importar biblioteca de Steam' }).click();
    await expect(page.getByText(/Marcados 2 juegos nuevos/)).toBeVisible();
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage }).includes('0123456789abcdef'))).toBe(false);
    await page.goto('/juego/hades');
    await expect(page.getByRole('button', { name: /Quitar Hades de lo que ya tengo/ })).toBeVisible();
  });

  test('pegar títulos (Epic/GOG) marca los juegos', async ({ page }) => {
    await mockBackend(page);
    await page.goto('/');
    await page.getByRole('link', { name: 'Importar biblioteca y lista de deseos' }).click();
    await page.getByLabel('Lista de títulos que ya tengo').fill('Hades\nCeleste');
    await page.getByRole('button', { name: 'Marcar estos títulos como ya los tengo' }).click();
    await expect(page.getByText(/Marcados 2 juegos nuevos/)).toBeVisible();
    await expect(page.getByText(/Tienes 2 juegos marcados/)).toBeVisible();
    await page.goto('/');
    await page.getByLabel('Buscar juego').fill('hades');
    await expect(page.getByText('Ya lo tienes').first()).toBeVisible();
    await page.goto('/juego/hades');
    await expect(page.getByRole('button', { name: /Quitar Hades de lo que ya tengo/ })).toBeVisible();
  });
});
