import { test, expect, type Page } from '@playwright/test';
import { mockBackend } from './helpers';

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

async function mockFeedback(page: Page, answer: unknown = 'ok') {
  const sent: Record<string, unknown>[] = [];
  await page.route('**/rest/v1/rpc/submit_feedback', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    sent.push(JSON.parse(r.request().postData() ?? '{}') as Record<string, unknown>);
    return r.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: JSON.stringify(answer) });
  });
  return sent;
}

test.use({ viewport: { width: 390, height: 844 } });

test('Comentarios: enviar un error con contacto opcional', async ({ page }) => {
  await mockBackend(page);
  const sent = await mockFeedback(page);
  await page.goto('/comentarios');
  await page.getByRole('radio', { name: 'Error' }).click();
  await page.getByLabel('Tu mensaje').fill('La ficha de RDR2 no abre desde el carrusel');
  await page.getByLabel('Correo de contacto (opcional)').fill('ana@correo.es');
  await page.getByRole('button', { name: 'Enviar comentario' }).click();
  await expect(page.getByText('¡Gracias! Lo hemos recibido.')).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ p_kind: 'error', p_message: 'La ficha de RDR2 no abre desde el carrusel', p_contact: 'ana@correo.es' });
  await page.getByRole('button', { name: 'Enviar otro comentario' }).click();
  await expect(page.getByLabel('Tu mensaje')).toHaveValue('');
});

test('Comentarios: mensaje muy corto, límite diario y error de red', async ({ page }) => {
  await mockBackend(page);
  await mockFeedback(page, 'rate');
  await page.goto('/comentarios');
  await page.getByRole('button', { name: 'Enviar comentario' }).click();
  await expect(page.getByRole('alert')).toContainText('mínimo 5');
  await page.getByLabel('Tu mensaje').fill('Muy buena app, gracias');
  await page.getByRole('button', { name: 'Enviar comentario' }).click();
  await expect(page.getByRole('alert')).toContainText('mañana');
  await page.unroute('**/rest/v1/rpc/submit_feedback');
  await page.route('**/rest/v1/rpc/submit_feedback', (r) => (r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: CORS }) : r.fulfill({ status: 500, headers: CORS, body: 'x' })));
  await page.getByRole('button', { name: 'Enviar comentario' }).click();
  await expect(page.getByRole('alert')).toContainText('No se pudo enviar');
});

test('La web enlaza a Comentarios desde el pie', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'Enviar comentarios' }).click();
  await expect(page).toHaveURL(/comentarios/);
});
