import { test, expect } from '@playwright/test';
import { FREE_GAME, hasNoHorizontalOverflow, mockBackend } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

const row = (game_title: string, store: string, price: number, image_url: string | null = null, kind: string | null = null) => ({
  country: 'ES', currency: 'EUR', discount_pct: 60, game_title, image_url, last_seen_at: new Date(Date.now() - 3600_000).toISOString(),
  price, regular_price: price * 2.5, store, url: `https://x.test/${store}`, kind,
});
// Lo que Epic responde de verdad: la ficha en venta con su precio normal y, aparte, la oferta del regalo a 0.
const EPIC = [{ title: FREE_GAME.title, price: 0, regular: 1349 }, { title: FREE_GAME.title, price: 0, regular: 0 }];

for (const [ui, before] of [['web', /antes 13,49/], ['ios', /Antes 13,49/]] as const) {
  test(`${ui}: el gratis enseña el precio habitual que da la tienda de Epic, en portada y en /gratis`, async ({ page }) => {
    await mockBackend(page, { free: [{ ...FREE_GAME, regular_price: null, currency: null }], epic: EPIC });
    for (const path of ['/', '/gratis']) {
      await page.goto(`${path}?${ui}=1&nointro=1`);
      await expect(page.getByText(before).last()).toBeVisible();
    }
  });

  test(`${ui}: si Epic no da precio, no se enseña ninguno`, async ({ page }) => {
    await mockBackend(page, { free: [FREE_GAME], epic: [EPIC[1]] });
    const asked = page.waitForResponse((r) => r.url().includes('epicgames.com') && r.request().method() === 'POST');
    await page.goto(`/gratis?${ui}=1&nointro=1`);
    await asked;
    await expect(page.getByRole('link', { name: /Canjear Mark of the Deep/ })).toBeVisible();
    await expect(page.getByText(/antes \d/i)).toHaveCount(0);
  });

  test(`${ui}: empate en el mejor precio: se nombran las dos tiendas y las dos filas lo llevan`, async ({ page }) => {
    await mockBackend(page, { gogPrice: '17.49' });
    await page.goto(`/juego/hades?${ui}=1&nointro=1`);
    await expect(page.getByText(/^Mejor precio en (Steam y GOG|GOG y Steam)$/)).toBeVisible();
    await expect(ui === 'web' ? page.locator('.offer.best') : page.getByRole('link', { name: /mejor precio, 17,49/ })).toHaveCount(2);
    await page.getByText('¿Dónde está más barato Hades?').click();
    await expect(page.getByText(/en (Steam y GOG|GOG y Steam), al mismo precio: 17,49/)).toBeVisible();
    expect(await hasNoHorizontalOverflow(page)).toBe(true);
  });
}

test('/ofertas A-Z: ni variantes ni DLC; con la casilla vuelven', async ({ page }) => {
  await mockBackend(page, { deals: [
    row('7 Days to Die', 'steam', 18.53), row('7 Days to Die - Console Edition (Game Preview)', 'xbox', 14.99), row('A Little to the Left: Cupboards & Drawers', 'steam', 4.49, null, 'extra'),
    row('A Little to the Left', 'steam', 5.99), row('Age of Empires IV:  The Sultans Ascend', 'steam', 5.24, null, 'extra'), row('Hollow Knight: Silksong', 'steam', 15.99),
  ] });
  await page.goto('/ofertas?web=1&orden=title');
  await expect(page.locator('.tile-t')).toHaveText([/^7 Days to Die/, 'A Little to the Left', 'Hollow Knight: Silksong']);
  await page.getByLabel('Incluir packs y DLC').check();
  await expect(page.locator('.tile-t')).toHaveCount(5);
});

test('portada: el sello dice qué se revisó y cuándo se miran los demás precios', async ({ page }) => {
  await mockBackend(page, { deals: [row('Hades', 'gog', 9.99)] });
  await page.goto('/?web=1');
  await expect(page.getByText(/Ofertas revisadas (hoy|ayer) a las \d\d:\d\d\. Al abrir un juego, miramos su precio en ese momento\./)).toBeVisible();
});

test('mientras carga la imagen, la portada lleva el nombre del juego', async ({ page }) => {
  await mockBackend(page, { deals: [row('Hades', 'steam', 9.99, 'https://cdn.cloudflare.steamstatic.com/steam/apps/1/header.jpg')] });
  let release = () => {};
  const gate = new Promise<void>((r) => { release = r; });
  await page.route(/steamstatic\.com/, async (r) => { await gate; await r.fallback(); });
  await page.goto('/ofertas?web=1');
  const cover = page.locator('.tile .cover').first();
  await expect(cover.getByText('Hades')).toBeVisible();
  release();
  await expect(cover.getByText('Hades')).toHaveCount(0);
});

test('Prime: los títulos largos se leen enteros', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await mockBackend(page);
  for (const ui of ['web', 'ios']) {
    await page.goto(`/gratis?${ui}=1&nointro=1`);
    const title = page.getByText(/^Warhammer 40,000: Space Marine, Master/).last();
    await expect(title).toBeVisible();
    expect(await title.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && getComputedStyle(el).webkitLineClamp === 'none'), ui).toBe(true);
  }
});
