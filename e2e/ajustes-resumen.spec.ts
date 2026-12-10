import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

test('iPhone: Ajustes resume favoritos, avisos y juegos que ya tienes', async ({ page }) => {
  await mockBackend(page);
  await page.addInitScript(() => {
    localStorage.setItem('favorites.v1', JSON.stringify([{ key: 'hades', title: 'Hades' }, { key: 'celeste', title: 'Celeste' }]));
    localStorage.setItem('owned.v1', JSON.stringify(['doom']));
  });
  await page.goto('/ajustes?ios=1');
  await expect(page.getByLabel('Favoritos: 2')).toBeVisible();
  await expect(page.getByLabel('Los tienes: 1')).toBeVisible();
  await expect(page.getByLabel('Avisos: 0')).toBeVisible();
});
