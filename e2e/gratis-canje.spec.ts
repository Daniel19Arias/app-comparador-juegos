import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('inicio → Gratis: guía de canje con pasos', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/?ios=1&nointro=1');
  await page.getByRole('link', { name: 'Gratis', exact: true }).first().click();
  await expect(page).toHaveURL(/gratis/);
  await expect(page.getByText('Juegos gratis y cómo canjearlos').first()).toBeVisible();
  await page.getByText('Leer los pasos por escrito').click();
  await expect(page.getByRole('heading', { name: 'Juegos gratis de Epic Games' })).toBeVisible();
  await expect(page.getByText('1. Pulsa «Canjear en Epic Games»: se abre el juego en su tienda.')).toBeVisible();
  await expect(page.getByText('Juegos con Amazon Prime')).toBeVisible();
  await expect(page.getByText('Gratis para todos: solo necesitas una cuenta de Epic (también gratuita).')).toBeVisible();
  await expect(page.getByText('Solo si eres miembro de Prime: sin suscripción no son gratis.')).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(over).toBe(false);
});
