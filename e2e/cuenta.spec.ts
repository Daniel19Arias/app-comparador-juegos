import { test, expect, type Page } from '@playwright/test';
import { mockBackend } from './helpers';

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const SESSION = { access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { email: 'ana@correo.es' } };

/** Simula Supabase Auth y la tabla user_data. `remote` = filas que ya hay en la nube. */
async function mockAuth(page: Page, o: { remote?: unknown[]; signupConfirm?: boolean; badLogin?: boolean; downloads?: unknown } = {}) {
  const calls: string[] = [];
  const uploads: unknown[] = [];
  const fulfill = (r: import('@playwright/test').Route, body: unknown, status = 200) =>
    r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: CORS }) : r.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/auth/v1/**', (r) => {
    const u = new URL(r.request().url());
    calls.push(u.pathname + u.search);
    if (u.pathname.endsWith('/token')) return fulfill(r, o.badLogin ? { error_code: 'invalid_credentials', msg: 'Invalid login credentials' } : SESSION, o.badLogin ? 400 : 200);
    if (u.pathname.endsWith('/signup')) return fulfill(r, o.signupConfirm ? { id: 'u1', email: 'ana@correo.es' } : SESSION);
    return fulfill(r, {});
  });
  await page.route('**/rest/v1/user_data*', (r) => {
    if (r.request().method() === 'POST') { uploads.push(JSON.parse(r.request().postData() ?? '[]')); return fulfill(r, {}, 201); }
    return fulfill(r, o.remote ?? []);
  });
  await page.route('**/rest/v1/rpc/delete_my_account', (r) => { calls.push('delete_my_account'); return fulfill(r, null, 204); });
  await page.route('**/rest/v1/rpc/download_stats', (r) => fulfill(r, o.downloads ?? null));
  return { calls, uploads };
}

test.use({ viewport: { width: 390, height: 844 } });

test('Cuenta: entrar muestra la sesión y sincroniza uniendo lo de antes con lo de la nube', async ({ page }) => {
  await mockBackend(page);
  const m = await mockAuth(page, { remote: [{ key: 'favorites.v1', value: JSON.stringify([{ key: 'portal-2', title: 'Portal 2' }]), updated_at: '2026-12-01T00:00:00Z' }] });
  await page.addInitScript(() => { if (!localStorage.getItem('favorites.v1')) localStorage.setItem('favorites.v1', JSON.stringify([{ key: 'hades', title: 'Hades' }])); });
  await page.goto('/cuenta');
  await page.getByLabel('Correo electrónico').fill('ana@correo.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura-1');
  await page.getByRole('button', { name: 'Entrar con correo' }).click();
  await expect(page.getByText('ana@correo.es').first()).toBeVisible();
  await expect(page.getByText(/sincronizados/)).toBeVisible();
  const favs = JSON.parse((await page.evaluate(() => localStorage.getItem('favorites.v1'))) ?? '[]') as { key: string }[];
  expect(favs.map((f) => f.key).sort()).toEqual(['hades', 'portal-2']);
  expect(m.uploads.length).toBeGreaterThan(0); // lo unido se sube
});

test('Cuenta: contraseña incorrecta muestra el error en español', async ({ page }) => {
  await mockBackend(page);
  await mockAuth(page, { badLogin: true });
  await page.goto('/cuenta');
  await page.getByLabel('Correo electrónico').fill('ana@correo.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('mala-clave-1');
  await page.getByRole('button', { name: 'Entrar con correo' }).click();
  await expect(page.getByRole('alert')).toContainText('Correo o contraseña incorrectos');
});

test('Cuenta: crear cuenta que exige confirmar el correo, y validación local', async ({ page }) => {
  await mockBackend(page);
  await mockAuth(page, { signupConfirm: true });
  await page.goto('/cuenta');
  await page.getByRole('radio', { name: 'Crear cuenta' }).click();
  await page.getByLabel('Correo electrónico').fill('no-es-correo');
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura-1');
  await page.getByRole('button', { name: 'Crear la cuenta' }).click();
  await expect(page.getByRole('alert')).toContainText('correo válido');
  await page.getByLabel('Correo electrónico').fill('ana@correo.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('corta');
  await page.getByRole('button', { name: 'Crear la cuenta' }).click();
  await expect(page.getByRole('alert')).toContainText('entre 8 y 72');
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura-1');
  await page.getByRole('button', { name: 'Crear la cuenta' }).click();
  await expect(page.getByRole('alert')).toContainText('confirmarla');
});

test('Cuenta: cerrar sesión y borrar la cuenta', async ({ page }) => {
  await mockBackend(page);
  const m = await mockAuth(page);
  await page.goto('/cuenta');
  await page.getByLabel('Correo electrónico').fill('ana@correo.es');
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura-1');
  await page.getByRole('button', { name: 'Entrar con correo' }).click();
  await expect(page.getByRole('button', { name: 'Borrar mi cuenta' })).toBeVisible();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Borrar mi cuenta' }).click();
  await expect(page.getByRole('alert')).toContainText('Cuenta borrada');
  expect(m.calls).toContain('delete_my_account');
  await expect(page.getByRole('button', { name: 'Entrar con correo' })).toBeVisible();
});

test('Cuenta: Google lleva a Supabase con la vuelta a la web, y la vuelta inicia sesión', async ({ page }) => {
  await mockBackend(page);
  await mockAuth(page);
  await page.goto('/cuenta');
  await expect(page.getByRole('button', { name: 'Continuar con Google' })).toBeVisible();
  const tok = `x.${Buffer.from(JSON.stringify({ email: 'g@x.com' })).toString('base64url')}.y`;
  await page.goto(`/#access_token=${tok}&refresh_token=r&expires_in=3600`);
  await expect(page).toHaveURL(/cuenta/);
  await expect(page.getByText('g@x.com').first()).toBeVisible();
});

test('La web muestra el enlace a la cuenta y no al revés al estilo iPhone', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Cuenta' })).toBeVisible();
});

for (const owner of [true, false]) {
  test(`Cuenta: el contador de descargas ${owner ? 'lo ve el dueño' : 'no lo ve otra cuenta'}`, async ({ page }) => {
    await mockBackend(page);
    await mockAuth(page, owner ? { downloads: { ios: { today: 2, week: 5, total: 12 }, android: { today: 0, week: 1, total: 3 } } } : {});
    await page.goto('/cuenta');
    await page.getByLabel('Correo electrónico').fill('ana@correo.es');
    await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura-1');
    const asked = page.waitForResponse((r) => r.url().includes('/rpc/download_stats') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Entrar con correo' }).click();
    await asked;
    await expect(page.getByText(/sincronizados/)).toBeVisible();
    if (owner) {
      await expect(page.getByText('iPhone: Hoy 2 · 7 días 5 · Total 12')).toBeVisible();
      await expect(page.getByText('Android: Hoy 0 · 7 días 1 · Total 3')).toBeVisible();
    } else {
      await expect(page.getByText('Descargas de la app')).toHaveCount(0);
    }
  });
}
