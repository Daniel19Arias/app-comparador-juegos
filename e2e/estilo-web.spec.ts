import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test('?classic=1 devuelve la web al diseño «estantería» aunque se hubiera pedido el estilo app', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/?ios=1');
  await expect(page.getByRole('navigation', { name: 'Secciones de Gangazo' })).toHaveCount(0);
  await page.goto('/?classic=1');
  await expect(page.getByRole('navigation', { name: 'Secciones de Gangazo' })).toBeVisible();
});
