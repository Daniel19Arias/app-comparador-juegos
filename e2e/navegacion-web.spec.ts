import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

const nav = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'Secciones de Gangazo' });

for (const [name, size] of [['móvil', { width: 390, height: 844 }], ['ordenador', { width: 1280, height: 800 }]] as const) {
  test.describe(name, () => {
    test.use({ viewport: size });

    test('la navegación lleva entre las pantallas y marca la activa', async ({ page }) => {
      await mockBackend(page);
      await page.goto('/');
      await expect(nav(page).getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'page');

      await nav(page).getByRole('link', { name: 'Novedades' }).click();
      await expect(page).toHaveURL(/\/novedades/);
      await expect(nav(page).getByRole('link', { name: 'Novedades' })).toHaveAttribute('aria-current', 'page');

      await nav(page).getByRole('link', { name: 'Ajustes' }).click();
      await expect(page).toHaveURL(/\/ajustes/);
      await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();

      await nav(page).getByRole('link', { name: 'Favoritos' }).click();
      await expect(page).toHaveURL(/fav=1/);
      await expect(nav(page).getByRole('link', { name: 'Favoritos' })).toHaveAttribute('aria-current', 'page');

      await nav(page).getByRole('link', { name: 'Inicio' }).click();
      await expect(nav(page).getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'page');
    });

    test('la barra va arriba en ordenador y abajo en móvil, y no desborda', async ({ page }) => {
      await mockBackend(page);
      await page.goto('/');
      const box = await nav(page).boundingBox();
      expect(box).not.toBeNull();
      if (size.width >= 720) expect(box!.y).toBeLessThan(80);
      else expect(box!.y + box!.height).toBeGreaterThan(size.height - 4);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over).toBeLessThanOrEqual(0);
    });
  });
}
