import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

test('iPhone: Favoritos se puede ordenar A-Z', async ({ page }) => {
  await mockBackend(page);
  await page.addInitScript(() => {
    localStorage.setItem('favorites.v1', JSON.stringify([{ key: 'hades', title: 'Hades' }, { key: 'celeste', title: 'Celeste' }]));
  });
  await page.goto('/?ios=1&fav=1');
  await page.getByLabel('Ordenar: A-Z').click();
  const rows = page.getByRole('link', { name: /Abrir ficha|Hades|Celeste/ });
  await expect(rows.first()).toContainText('Celeste');
});
