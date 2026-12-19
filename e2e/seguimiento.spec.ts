import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test('seguimiento: envía solo contadores anónimos (pantalla y búsqueda), sin títulos', async ({ page }) => {
  await mockBackend(page);
  const bodies: string[] = [];
  await page.route('**/rest/v1/rpc/track_events', (r) => { bodies.push(r.request().postData() ?? ''); void r.fulfill({ status: 204, body: '' }); });
  await page.goto('/?ios=1&nointro=1');
  await page.getByPlaceholder(/Buscar juegos/).fill('hades');
  await page.keyboard.press('Enter');
  await expect.poll(() => bodies.length, { timeout: 15000 }).toBeGreaterThan(0);
  const all = bodies.join(' ');
  expect(all).toContain('screen_inicio');
  expect(all).toContain('"search":1');
  expect(all).not.toMatch(/hades/i);
});
