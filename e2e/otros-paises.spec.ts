import { expect, test } from '@playwright/test';
import { mockBackend } from './helpers';

test('«En otros países» es bajo demanda, muestra cada moneda sin convertir y tolera fallos', async ({ page }) => {
  await mockBackend(page, { regional: true });
  await page.goto('/juego/hades');
  await expect(page.getByRole('heading', { name: 'En otros países' })).toBeVisible();
  await expect(page.getByText(/bloquean comprar con otra región/)).toBeVisible();
  await expect(page.getByText('Estados Unidos')).toHaveCount(0); // nada hasta pulsar
  await page.getByRole('button', { name: 'Ver precios en otros países' }).click();
  await expect(page.getByRole('link', { name: /Estados Unidos: .*en Steam/ })).toContainText('19,99');
  await expect(page.getByRole('link', { name: /Reino Unido: .*en Steam/ })).toContainText('15,99');
  await expect(page.getByText('en su moneda').first()).toBeVisible();
  await expect(page.getByText('Sin precio')).toBeVisible(); // México sin resultados; Xbox/PlayStation caídos no rompen nada
});
