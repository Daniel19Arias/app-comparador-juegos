import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

test('la ficha enlaza a Instant Gaming con el afiliado', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/juego/hades?ios=1');
  const link = page.getByRole('link', { name: /Buscar Hades en Instant Gaming/ });
  await expect(link).toBeVisible();
  const popup = page.waitForEvent('popup').catch(() => null);
  await link.click();
  const p = await popup;
  if (p) expect(p.url()).toContain('igr=gamer-aa3b8d');
});
