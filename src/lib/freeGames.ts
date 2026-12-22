import { StoreError } from '../stores/errors';

export interface FreeGame {
  store: 'epic';
  storeGameId: string;
  title: string;
  imageUrl: string | null;
  url: string;
  startsAt: string | null;
  endsAt: string | null;
  /** Precio habitual real que da Epic (unidades, no céntimos); null si no lo da o es 0. */
  regularPrice: number | null;
  currency: string | null;
}

export interface FreeGameRow {
  store_id: string;
  store_game_id: string;
  title: string;
  image_url: string | null;
  url: string;
  starts_at: string | null;
  ends_at: string | null;
  last_seen_at: string;
  /** Requiere la migración 0020; null si la fuente no da precio habitual. */
  regular_price: number | null;
  currency: string | null;
}

export const EPIC_FREE_URL =
  'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=es-ES&country=ES&allowCountries=ES';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

const HEX_ID = /^[0-9a-f]{32}$/i;

/** Limpia un slug candidato: descarta vacíos, "[]" e identificadores hexadecimales (no son páginas); quita "/home". */
function cleanSlug(v: unknown): string | null {
  const s = str(v);
  if (!s || s === '[]') return null;
  const slug = s.replace(/\/home$/, '');
  return slug && !HEX_ID.test(slug) ? slug : null;
}

const mappingSlugs = (v: unknown): { slug: string | null; home: boolean }[] =>
  (Array.isArray(v) ? v : []).filter(isObj).map((m) => ({ slug: cleanSlug(m.pageSlug), home: m.pageType === 'productHome' }));

/**
 * Slug de la página del producto. Epic no es consistente: `urlSlug` a veces es un identificador, así que
 * primero van los mapeos de página `productHome` (los que usa la propia tienda), luego `productSlug`,
 * después cualquier otro mapeo y por último `urlSlug`.
 */
export function epicSlug(el: Obj): string | null {
  const mappings = [...mappingSlugs((el.catalogNs as Obj | undefined)?.mappings), ...mappingSlugs(el.offerMappings)].filter((m) => m.slug);
  return (
    mappings.find((m) => m.home)?.slug ??
    cleanSlug(el.productSlug) ??
    mappings[0]?.slug ??
    cleanSlug(el.urlSlug) ??
    null
  );
}

export const epicStoreUrl = (slug: string): string => `https://store.epicgames.com/es-ES/p/${slug}`;

/** Sin slug fiable se enlaza a la búsqueda de la tienda: peor que la página, pero nunca una URL rota. */
export const epicSearchUrl = (title: string): string => `https://store.epicgames.com/es-ES/browse?q=${encodeURIComponent(title)}`;

/**
 * Promoción gratis (descuento 100 %) vigente ahora o, si no la hay, la próxima ya anunciada.
 * Guardar la próxima permite que la vista `current_free_games` la muestre sola al llegar su `starts_at`
 * (Epic rota los jueves a las 16:00 UTC y la ingesta solo corre una vez al día).
 */
function freePromo(el: Obj, now: Date): { start: string | null; end: string | null } | null {
  const promos = el.promotions as Obj | null | undefined;
  const scan = (groups: unknown, upcoming: boolean) => {
    if (!Array.isArray(groups)) return null;
    for (const g of groups) {
      const offers = isObj(g) ? g.promotionalOffers : undefined;
      if (!Array.isArray(offers)) continue;
      for (const o of offers) {
        if (!isObj(o)) continue;
        const start = str(o.startDate);
        const end = str(o.endDate);
        const future = !!start && Date.parse(start) > now.getTime();
        if (future !== upcoming) continue;
        if (end && Date.parse(end) <= now.getTime()) continue;
        if (num((o.discountSetting as Obj | undefined)?.discountPercentage) === 0) return { start, end };
      }
    }
    return null;
  };
  return scan(promos?.promotionalOffers, false) ?? scan(promos?.upcomingPromotionalOffers, true);
}

/**
 * Juegos de Epic gratis ahora (o ya anunciados con fecha de inicio futura) a partir del JSON de freeGamesPromotions.
 * Pura. Lanza StoreError('epic','parse') si falta data.Catalog.searchStore.elements.
 * AVISO: la forma del JSON se escribió de memoria y NO está verificada contra la red real.
 */
export function parseEpicFreeGames(json: unknown, now: Date = new Date()): FreeGame[] {
  const elements = ((((json as Obj | null)?.data as Obj | undefined)?.Catalog as Obj | undefined)?.searchStore as Obj | undefined)
    ?.elements;
  if (!Array.isArray(elements)) throw new StoreError('parse', 'epic', 'epic: falta data.Catalog.searchStore.elements');

  const out: FreeGame[] = [];
  for (const el of elements) {
    if (!isObj(el)) continue;
    const title = str(el.title);
    const id = str(el.id);
    if (!title || !id) continue;
    const slug = epicSlug(el);

    const total = (el.price as Obj | undefined)?.totalPrice as Obj | undefined;
    const promo = freePromo(el, now);
    // Gratis por promoción vigente; el precio a 0 solo cuenta si el original era > 0 (no los siempre gratis).
    const zeroPriced = num(total?.discountPrice) === 0 && (num(total?.originalPrice) ?? 0) > 0;
    if (!promo && !zeroPriced) continue;

    const original = num(total?.originalPrice);
    const code = str(total?.currencyCode)?.toUpperCase() ?? null;
    const decimals = num((total?.currencyInfo as Obj | undefined)?.decimals) ?? 2;
    // Solo precio REAL: original > 0 y moneda ISO válida; si no, null (no se muestra nada).
    const regularPrice = original != null && original > 0 && code && /^[A-Z]{3}$/.test(code) && decimals >= 0 && decimals <= 4
      ? Math.round(original) / 10 ** decimals
      : null;

    const images = Array.isArray(el.keyImages) ? el.keyImages.filter(isObj) : [];
    const img = images.find((i) => i.type === 'OfferImageWide') ?? images.find((i) => i.type === 'Thumbnail') ?? images[0];
    out.push({
      store: 'epic',
      storeGameId: id,
      title,
      imageUrl: str(img?.url),
      url: slug ? epicStoreUrl(slug) : epicSearchUrl(title),
      startsAt: promo?.start ?? null,
      endsAt: promo?.end ?? null,
      regularPrice,
      currency: regularPrice != null ? code : null,
    });
  }
  return out;
}

export const buildFreeGameRow = (g: FreeGame, now: string): FreeGameRow => ({
  store_id: g.store,
  store_game_id: g.storeGameId,
  title: g.title,
  image_url: g.imageUrl,
  url: g.url,
  starts_at: g.startsAt,
  ends_at: g.endsAt,
  last_seen_at: now,
  regular_price: g.regularPrice,
  currency: g.currency,
});
