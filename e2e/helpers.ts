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
  /** Steam responde con precio en USD (US) y GBP (GB) y sin resultados en MX («En otros países»). */
  regional?: boolean;
  /** Respuesta de IPlayerService/GetOwnedGames. */
  library?: unknown;
  /** Nintendo eShop devuelve Hades (24,99 €); sin esto responde sin resultados. */
  nintendo?: boolean;
  /** Fichas que devuelve la búsqueda de Epic; sin esto responde con un fallo. */
  epic?: { title: string; price: number; regular: number }[];
  /** Precio de Hades en GOG (12,49 € si no se dice). */
  gogPrice?: string;
  /** GOG no contesta nunca. */
  gogHangs?: boolean;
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
  // La analítica de Vercel solo existe en producción: en las pruebas devolvería la página HTML y daría un error de sintaxis.
  await page.route('**/_vercel/**', (r) => r.fulfill({ status: 204, body: '' }));

  await page.route('**/cdn.cloudflare.steamstatic.com/**', (r) => r.fulfill({ body: PNG, contentType: 'image/png' }));

  const view = (pattern: string, data: unknown[] | undefined) =>
    page.route(pattern, (r) => (r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: CORS }) : json(r, data ?? [])));
  await view('**/rest/v1/current_free_games*', o.free);
  await view('**/rest/v1/featured_deals*', o.deals);
  await view('**/rest/v1/current_releases*', o.releases);
  await view('**/rest/v1/price_history*', o.history);

  await page.route('**/rest/v1/rpc/track_events', (r) => r.fulfill({ status: 204, body: '' }));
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
        ? [{ id: 1, name: 'Tráiler de lanzamiento', thumbnail: 'https://shared.akamai.steamstatic.com/t.jpg', dash_h264: 'https://video.akamai.steamstatic.com/d.mpd', hls_h264: 'https://video.akamai.steamstatic.com/h.m3u8' }]
        : undefined;
      return json(r, { [id]: { success: true, data: { type: id === '1675200' ? 'hardware' : 'game', name: id === '620' ? 'Portal 2' : 'Hades', movies } } });
    }
    if (target.includes('featuredcategories')) {
      return json(r, { top_sellers: { items: [{ id: 1675200, name: 'Steam Deck', final_price: 41900, currency: 'EUR', discount_percent: 0 }, { id: 1145360, name: 'Hades', final_price: 1749, currency: 'EUR', discount_percent: 30 }, { id: 620, name: 'Portal 2', final_price: 0, currency: 'EUR', discount_percent: 0 }] } });
    }
    if (target.includes('steampowered')) {
      const cc = new URL(target).searchParams.get('cc');
      const regional = o.regional && cc ? { US: { final: 1999, initial: 1999, currency: 'USD' }, GB: { final: 1599, initial: 1599, currency: 'GBP' } }[cc] : undefined;
      if (o.regional && cc === 'MX') return json(r, { items: [] });
      return json(r, regional ? { items: [{ id: 1145360, name: 'Hades', price: regional }] } : { items: [{ id: 1145360, name: 'Hades', price: { final: 1749, initial: 2499, currency: 'EUR' } }] });
    }
    if (target.includes('catalog.gog.com')) {
      if (o.gogHangs) return new Promise<void>(() => {});
      return json(r, { products: [{ id: '1', title: 'Hades', storeLink: 'https://www.gog.com/game/hades', price: { finalMoney: { amount: o.gogPrice ?? '12.49', currency: 'EUR' }, baseMoney: { amount: '24.99' } } }] });
    }
    if (target.includes('searching.nintendo-europe.com')) {
      const docs = o.nintendo
        ? [{ title: 'Hades', url: '/es-es/Juegos/Programas-descargables-Nintendo-Switch/Hades-1821819.html', nsuid_txt: ['70010000033132'], price_regular_f: 24.99, price_lowest_f: 24.99, system_names_txt: ['Nintendo Switch'] }]
        : [];
      return json(r, { response: { numFound: docs.length, start: 0, docs } });
    }
    if (target.includes('epicgames') && o.epic) {
      const elements = o.epic.map((g, i) => ({ title: g.title, id: `e${i}`, productSlug: null, urlSlug: 'x', keyImages: [], price: { totalPrice: { discountPrice: g.price, originalPrice: g.regular, currencyCode: 'EUR', currencyInfo: { decimals: 2 } } } }));
      return json(r, { data: { Catalog: { searchStore: { elements } } } });
    }
    // Epic y Xbox: sin resultados; el resto de tiendas que fallen no debe romper nada.
    return r.fulfill({ status: 500, headers: CORS, body: 'x' });
  });
}

/** Sin desbordamiento horizontal: la página no se desplaza de lado. */
export async function hasNoHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}
