import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';
test.use({ viewport: { width: 390, height: 844 } });

test('iPhone: Ajustes tiene «Avisar de todos mis favoritos» y se recuerda', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/ajustes?ios=1');
  const sw = page.getByRole('switch', { name: 'Avisar de todos mis favoritos' });
  await expect(sw).toBeVisible();
  await expect(sw).not.toBeChecked();
  await sw.click();
  await expect(sw).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('favalerts.v1'))).toBe('1');
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Avisar de todos mis favoritos' })).toBeChecked();
});
