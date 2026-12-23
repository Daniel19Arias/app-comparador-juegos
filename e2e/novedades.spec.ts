import { expect, test } from '@playwright/test';
import { mockBackend } from './helpers';

const row = (o: Record<string, unknown>) => ({
  store: 'steam', url: 'https://store.steampowered.com/app/1', image_url: null, kind: 'new',
  release_date: null, price: null, currency: null, discount_pct: null, ...o,
});

test.describe('novedades', () => {
  test('desde el inicio se abre Novedades con GTA VI disponible y enlaces de tienda', async ({ page }) => {
    await mockBackend(page, {
      releases: [
        row({ title: 'Juego Nuevo', price: 19.99, currency: 'EUR' }),
        row({ title: 'Algo Demo', url: 'https://store.steampowered.com/app/2' }),
        row({ title: 'Juego Futuro', kind: 'upcoming', release_date: '2099-12-10', url: 'https://store.steampowered.com/app/3' }),
        row({ title: 'Futuro Sin Fecha', kind: 'upcoming', url: 'https://store.steampowered.com/app/4' }),
      ],
    });
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Secciones de Gangazo' }).getByRole('link', { name: 'Novedades' }).click();
    await expect(page).toHaveURL(/\/novedades$/);
    await expect(page.getByRole('heading', { name: 'Novedades' })).toBeVisible();

    // GTA VI: lista manual, ya disponible, con las dos tiendas.
    await expect(page.getByText('Grand Theft Auto VI').last()).toBeVisible();
    await expect(page.getByText(/Salió el 19 nov 2026/).last()).toBeVisible();
    await expect(page.getByRole('link', { name: /Grand Theft Auto VI en PlayStation Store/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Grand Theft Auto VI en Xbox/ })).toBeVisible();

    await expect(page.getByText('Juego Nuevo').last()).toBeVisible();
    await expect(page.getByText(/Juego Futuro/).last()).toBeVisible();
    // El filtro de ruido: demos y próximos sin fecha no se muestran.
    await expect(page.getByText('Algo Demo')).toHaveCount(0);
    await expect(page.getByText('Futuro Sin Fecha')).toHaveCount(0);
  });

  test('sin datos de tiendas sigue mostrando la lista manual', async ({ page }) => {
    await mockBackend(page, { releases: [] });
    await page.goto('/novedades');
    await expect(page.getByText('Grand Theft Auto VI').last()).toBeVisible();
    await expect(page.getByText(/Todavía no hay datos de nuevos lanzamientos/)).toBeVisible();
  });

  test('el destacado por defecto es el más esperado y no se repite en las listas', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-26T12:00:00Z')); // una semana después de GTA VI
    await mockBackend(page, { releases: [row({ title: 'Juego Nuevo' })] });
    await page.goto('/novedades');
    const hero = page.getByLabel('Destacado: Grand Theft Auto VI');
    await expect(hero).toBeVisible();
    await expect(hero.getByText('Destacado', { exact: true })).toBeVisible();
    await expect(page.getByText('Grand Theft Auto VI')).toHaveCount(2); // 2 = nombre en la portada sin imagen + título del destacado (no sale otra vez en las listas)
    await expect(page.getByText('Juego Nuevo').last()).toBeVisible();
  });

  test('pasadas unas semanas del lanzamiento, GTA VI deja de ser el destacado y sale el siguiente', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-12T12:00:00Z'));
    await mockBackend(page, { releases: [row({ title: 'Juego Nuevo' })] });
    await page.goto('/novedades');
    await expect(page.getByLabel('Destacado: Fable')).toBeVisible();
    await expect(page.getByLabel('Destacado: Grand Theft Auto VI')).toHaveCount(0);
    await expect(page.getByText('Grand Theft Auto VI').last()).toBeVisible(); // sigue en «Recién salidos» hasta los 45 días
  });

  test('un favorito pasa por delante del hype', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('favorites.v1', JSON.stringify([{ key: 'juego nuevo', title: 'Juego Nuevo' }])));
    await mockBackend(page, { releases: [row({ title: 'Juego Nuevo' })] });
    await page.goto('/novedades');
    const hero = page.getByLabel('Destacado: Juego Nuevo');
    await expect(hero).toBeVisible();
    await expect(hero.getByText(/favoritos/i)).toBeVisible();
    await expect(page.getByText('Grand Theft Auto VI').last()).toBeVisible(); // pasa a la lista
  });

  test('lo buscado se guarda y sube un juego (GTA por su alias)', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('searches.v1', JSON.stringify(['gta'])));
    await mockBackend(page, { releases: [row({ title: 'Juego Nuevo' })] });
    await page.goto('/novedades');
    await expect(page.getByLabel('Destacado: Grand Theft Auto VI').getByText(/Lo has buscado: «gta»/i)).toBeVisible();
  });
});

test.describe('destacado en pantalla ancha', () => {
  test('en ordenador la imagen va a la izquierda y no se estira a tira fina', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-26T12:00:00Z'));
    await page.setViewportSize({ width: 1400, height: 900 });
    await mockBackend(page, { releases: [] });
    await page.goto('/novedades');
    const hero = page.getByLabel('Destacado: Grand Theft Auto VI');
    await expect(hero).toBeVisible();
    const box = (await hero.boundingBox())!;
    const link = (await hero.getByRole('link', { name: /Xbox/ }).boundingBox())!;
    expect(box.height).toBeGreaterThan(150); // no es una tira
    expect(link.x).toBeGreaterThan(box.x + box.width * 0.4); // el texto queda a la derecha de la imagen
  });
});
