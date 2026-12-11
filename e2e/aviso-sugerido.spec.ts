import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

test('el aviso de precio ofrece objetivos de un toque', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/juego/hades?ios=1');
  await page.getByRole('button', { name: /^Avisarme si baja de/ }).first().click();
  await expect(page.getByText(/Aviso activo/)).toBeVisible();
});
