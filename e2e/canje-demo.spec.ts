import { test, expect } from '@playwright/test';
import { FREE_GAME, hasNoHorizontalOverflow, mockBackend } from './helpers';

// Sin movimiento: el botón que late no está nunca «quieto» para Playwright.
test.use({ viewport: { width: 390, height: 844 }, contextOptions: { reducedMotion: 'reduce' } });

for (const [name, url] of [['web', '/gratis?web=1'], ['app', '/gratis?ios=1&nointro=1']]) {
  test(`${name}: la demostración de canje avanza al tocarla y se puede cambiar de tienda`, async ({ page }) => {
    await mockBackend(page, { free: [FREE_GAME] });
    await page.goto(url);
    await expect(page.getByText('Cómo se canjea, paso a paso')).toBeVisible();
    await expect(page.getByText('Paso 1 de 5.')).toBeVisible();
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByText('Paso 2 de 5.')).toBeVisible();
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByText('Paso 3 de 5.')).toBeVisible();
    await page.getByRole('button', { name: 'Amazon Prime', exact: true }).click();
    await expect(page.getByText('Paso 1 de 6.')).toBeVisible();
    await page.getByRole('button', { name: '▶ Reproducir' }).click();
    await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect(page.getByText('Paso 2 de 6.')).toBeVisible({ timeout: 8000 });
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
  });
}
