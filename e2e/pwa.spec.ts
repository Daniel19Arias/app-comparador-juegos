import { test, expect } from '@playwright/test';
import { mockBackend } from './helpers';

test('es instalable: manifest válido, iconos y service worker publicados', async ({ page, request }) => {
  await mockBackend(page);
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');

  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const m = await res.json();
  expect(m.display).toBe('standalone');
  expect(m.start_url).toBe('/');
  expect(m.icons.some((i: { sizes: string }) => i.sizes === '192x192')).toBe(true);
  expect(m.icons.some((i: { sizes: string; purpose: string }) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true);
  for (const i of m.icons) expect((await request.get(i.src)).ok()).toBe(true);

  const sw = await request.get('/sw.js');
  expect(sw.ok()).toBe(true);
  expect(sw.headers()['content-type']).toContain('javascript');
});

test('las fuentes se sirven desde el propio sitio y no se pide nada a Google Fonts', async ({ page }) => {
  const hosts = new Set<string>();
  const fonts: string[] = [];
  await mockBackend(page);
  page.on('request', (r) => {
    const u = new URL(r.url());
    hosts.add(u.hostname);
    if (u.pathname.startsWith('/fonts/')) fonts.push(u.pathname);
  });
  await page.goto('/');
  await page.getByLabel('Buscar juego').waitFor();
  await page.evaluate(() => document.fonts.ready);
  expect(fonts.some((f) => f.endsWith('archivo-400.woff2'))).toBe(true);
  expect([...hosts].filter((h) => /google|gstatic/.test(h))).toEqual([]);
});
