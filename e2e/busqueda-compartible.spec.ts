import { expect, test } from '@playwright/test';
import { mockBackend } from './helpers';

test.describe('búsqueda compartible', () => {
  test('abrir /?q=… lanza la búsqueda y buscar actualiza la dirección', async ({ page }) => {
    await mockBackend(page, {});
    await page.goto('/?q=Hades');
    await expect(page.getByLabel('Buscar juego')).toHaveValue('Hades');
    await expect(page.getByText('Relevancia').first()).toBeVisible({ timeout: 15000 });

    // Nueva búsqueda: la dirección la recoge; al borrar, desaparece `q`.
    await page.getByLabel('Buscar juego').fill('Hollow Knight');
    await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBe('Hollow Knight');
    await page.getByLabel('Buscar juego').fill('');
    await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBeNull();
  });
});
