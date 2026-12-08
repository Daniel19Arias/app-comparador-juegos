import type { Page, Route } from '@playwright/test';

// 1x1 PNG: las portadas simuladas.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

export interface Backend {
  free?: unknown[];
  deals?: unknown[];
  releases?: unknown[];
  history?: unknown[];
  /** 'fail': todas las tiendas responden 500. */
  stores?: 'ok' | 'fail';
  /** Respuesta de la función request_tracking. */
  tracking?: string;
  /** Primera visita: se muestra la bienvenida. */
  firstVisit?: boolean;
  /** El appdetails de Steam incluye un tráiler. */
  trailer?: boolean;
  /** Respuesta de IWishlistService/GetWishlist. */
  wishlist?: unknown;
  /** Respuesta de IPlayerService/GetOwnedGames. */
  library?: unknown;
}

export const FREE_GAME = {
  title: 'Mark of the Deep', store: 'epic', url: 'https://store.epicgames.com/es-ES/p/mark-of-the-deep-f7dc08',
  image_url: null, starts_at: '2026-11-19T16:00:00+00:00', ends_at: new Date(Date.now() + 86_400_000).toISOString(),
};

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(body) });

/** Simula todo el tráfico externo; cualquier otra petición a un host que no sea localhost se aborta. */
export async function mockBackend(page: Page, o: Backend = {}): Promise<void> {
  // La bienvenida de primera visita se da por vista, salvo que la prueba pida lo contrario.
  if (!o.firstVisit) await page.addInitScript(() => { try { if (!localStorage.getItem('onboarded.v1')) localStorage.setItem('onboarded.v1', '1'); } catch { /* sin almacenamiento */ } });
  // El primero que se registra es el último que se consulta: aquí cae lo que nadie más atendió.
  await page.route('**/*', (route) => (new URL(route.request().url()).hostname === 'localhost' ? route.continue() : route.abort()));

  await page.route('**/cdn.cloudflare.steamstatic.com/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));

  const view = (pattern: string, data: unknown[] | undefined) =>
    page.route(pattern, (r) => (r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: CORS }) : json(r, data ?? [])));
  await view('**/rest/v1/current_free_games*', o.free);
  await view('**/rest/v1/featured_deals*', o.deals);
  await view('**/rest/v1/current_releases*', o.releases);
  await view('**/rest/v1/price_history*', o.history);

  await page.route('**/rest/v1/rpc/request_tracking', (r) =>
    r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: CORS }) : json(r, o.tracking ?? 'ok'),
  );

  await page.route('**/functions/v1/store-proxy*', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    if (o.stores === 'fail') return r.fulfill({ status: 500, headers: CORS, body: 'x' });
    const target = decodeURIComponent(new URL(r.request().url()).searchParams.get('url') ?? '');
    if (target.includes('GetOwnedGames')) return json(r, o.library ?? { response: { games: [{ name: 'Hades' }, { name: 'Portal 2' }] } });
    if (target.includes('IWishlistService')) return json(r, o.wishlist ?? { response: { items: [{ appid: 1145360 }, { appid: 620 }] } });
    if (target.includes('appdetails')) {
      const id = new URL(target).searchParams.get('appids') ?? '';
      const movies = o.trailer && target.includes('filters=movies')
        ? [{ name: 'Tráiler de lanzamiento', thumbnail: 'http://cdn.cloudflare.steamstatic.com/t.jpg', mp4: { '480': 'http://video.cloudflare.steamstatic.com/t_480.mp4', max: 'http://video.cloudflare.steamstatic.com/t_max.mp4' } }]
        : undefined;
      return json(r, { [id]: { success: true, data: { type: 'game', name: id === '620' ? 'Portal 2' : 'Hades', movies } } });
    }
    if (target.includes('steampowered')) {
      return json(r, { items: [{ id: 1145360, name: 'Hades', price: { final: 1749, initial: 2499, currency: 'EUR' } }] });
    }
    if (target.includes('catalog.gog.com')) {
      return json(r, { products: [{ id: '1', title: 'Hades', storeLink: 'https://www.gog.com/game/hades', price: { finalMoney: { amount: '12.49', currency: 'EUR' }, baseMoney: { amount: '24.99' } } }] });
    }
    // Epic y Xbox: sin resultados; el resto de tiendas que fallen no debe romper nada.
    return r.fulfill({ status: 500, headers: CORS, body: 'x' });
  });
}

/** Sin desbordamiento horizontal: la página no se desplaza de lado. */
export async function hasNoHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}
