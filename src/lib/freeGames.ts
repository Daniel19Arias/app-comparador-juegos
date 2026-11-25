import { StoreError } from '../stores/errors';

export interface FreeGame {
  store: 'epic';
  storeGameId: string;
  title: string;
  imageUrl: string | null;
  url: string;
  startsAt: string | null;
  endsAt: string | null;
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
}

export const EPIC_FREE_URL =
  'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=es-ES&country=ES&allowCountries=ES';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const first = (v: unknown): unknown => (Array.isArray(v) ? v[0] : undefined);

/** Slug de la página del producto; se prueban varios campos porque Epic no es consistente. */
export function epicSlug(el: Obj): string | null {
  const candidates = [
    el.productSlug,
    el.urlSlug,
    (first(el.offerMappings) as Obj | undefined)?.pageSlug,
    (first((el.catalogNs as Obj | undefined)?.mappings) as Obj | undefined)?.pageSlug,
  ];
  for (const c of candidates) {
    const s = str(c);
    // Algunos slugs vienen como "[]" o con "/home" al final.
    if (s && s !== '[]') return s.replace(/\/home$/, '');
  }
  return null;
}

export const epicStoreUrl = (slug: string): string => `https://store.epicgames.com/es-ES/p/${slug}`;

/** ¿Hay una promoción vigente (ahora) con descuento del 100 %? Devuelve sus fechas, o null. */
function activeFreePromo(el: Obj, now: Date): { start: string | null; end: string | null } | null {
  const groups = (el.promotions as Obj | null | undefined)?.promotionalOffers;
  if (!Array.isArray(groups)) return null;
  for (const g of groups) {
    const offers = isObj(g) ? g.promotionalOffers : undefined;
    if (!Array.isArray(offers)) continue;
    for (const o of offers) {
      if (!isObj(o)) continue;
      const start = str(o.startDate);
      const end = str(o.endDate);
      if (start && Date.parse(start) > now.getTime()) continue;
      if (end && Date.parse(end) <= now.getTime()) continue;
      if (num((o.discountSetting as Obj | undefined)?.discountPercentage) === 0) return { start, end };
    }
  }
  return null;
}

/**
 * Juegos de Epic gratis AHORA a partir del JSON de freeGamesPromotions.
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
    const slug = epicSlug(el);
    if (!title || !id || !slug) continue;

    const total = (el.price as Obj | undefined)?.totalPrice as Obj | undefined;
    const promo = activeFreePromo(el, now);
    // Gratis por promoción vigente; el precio a 0 solo cuenta si el original era > 0 (no los siempre gratis).
    const zeroPriced = num(total?.discountPrice) === 0 && (num(total?.originalPrice) ?? 0) > 0;
    if (!promo && !zeroPriced) continue;

    const images = Array.isArray(el.keyImages) ? el.keyImages.filter(isObj) : [];
    const img = images.find((i) => i.type === 'OfferImageWide') ?? images.find((i) => i.type === 'Thumbnail') ?? images[0];
    out.push({
      store: 'epic',
      storeGameId: id,
      title,
      imageUrl: str(img?.url),
      url: epicStoreUrl(slug),
      startsAt: promo?.start ?? null,
      endsAt: promo?.end ?? null,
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
});
