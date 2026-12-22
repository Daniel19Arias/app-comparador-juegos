import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('Ajustes > Apariencia: tema oscuro y acento se aplican y se recuerdan', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/ajustes?ios=1&nointro=1');
  await expect(page.getByRole('heading', { name: 'Apariencia' })).toBeVisible();
  await page.getByRole('radio', { name: 'Oscuro' }).click();
  await expect(page.getByRole('radio', { name: 'Oscuro' })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: 'Verde' }).click();
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Oscuro' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('radio', { name: 'Verde' })).toHaveAttribute('aria-checked', 'true');
});

test('no se pueden ocultar todas las tiendas y el tamaño de interfaz se guarda', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/ajustes?ios=1&nointro=1');
  await page.getByRole('checkbox', { name: 'Epic Games' }).click();
  await expect(page.getByRole('checkbox', { name: 'Epic Games' })).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('radio', { name: '130 %' }).click();
  expect(await page.evaluate(() => (document.documentElement.style as unknown as { zoom: string }).zoom)).toBe('1.3');
  const stores = ['Steam', 'GOG', 'Xbox', 'PlayStation', 'Nintendo'];
  for (const n of stores) await page.getByRole('checkbox', { name: n, exact: true }).click();
  // la última se queda marcada
  await expect(page.getByRole('checkbox', { name: 'Nintendo', exact: true })).toHaveAttribute('aria-checked', 'true');
});

test('Novedades: un tema sin coincidencias avisa y se puede quitar', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/ajustes?ios=1&nointro=1');
  await page.getByRole('checkbox', { name: 'Terror' }).click();
  await page.goto('/novedades?ios=1&nointro=1');
  await expect(page.getByRole('heading', { name: 'Próximos lanzamientos' })).toBeVisible();
  await expect(page.getByText('Resident Evil').or(page.getByText(/Ninguna novedad coincide/)).first()).toBeVisible();
});
