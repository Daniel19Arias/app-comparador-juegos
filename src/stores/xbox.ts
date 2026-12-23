import { sizedImage } from '../lib/imageSize';
import { storeFetchJson } from '../lib/http';
import { matchRank } from '../services/grouping';
import { StoreError } from './errors';
import type { StoreAdapter, Offer } from './types';

// Endpoints públicos de Microsoft (sin clave). Dos pasos: autosuggest -> detalle con precio.
const BASE = 'https://displaycatalog.mp.microsoft.com/v7.0';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Extrae ids de juegos de una respuesta autosuggest. Formato real: { Results: [{ ProductFamilyName, Products: [{ ProductId, Type, Title }] }] } */
export function parseXboxIds(json: unknown): string[] {
  return parseXboxSuggestions(json).map((x) => x.id);
}

function parseXboxSuggestions(json: unknown): { id: string; title: string }[] {
  if (!isObj(json) || !Array.isArray(json.Results)) throw new StoreError('parse', 'xbox');
  const ids: { id: string; title: string }[] = [];
  for (const r of json.Results) {
    if (!isObj(r) || !Array.isArray(r.Products)) throw new StoreError('parse', 'xbox');
    for (const p of r.Products) {
      if (isObj(p) && p.Type === 'Game' && typeof p.ProductId === 'string' && p.ProductId) ids.push({ id: p.ProductId, title: typeof p.Title === 'string' ? p.Title : '' });
    }
  }
  return ids;
}

/** Convierte la respuesta de /products en ofertas. Lanza StoreError('parse') si la forma es inválida. */
export function parseXboxProducts(json: unknown, country = 'ES', now = new Date().toISOString()): Offer[] {
  if (!isObj(json) || !Array.isArray(json.Products)) throw new StoreError('parse', 'xbox');
  const locale = `es-${country}`;
  return json.Products.map((p: unknown): Offer => {
    if (!isObj(p) || typeof p.ProductId !== 'string' || !Array.isArray(p.LocalizedProperties)) {
      throw new StoreError('parse', 'xbox');
    }
    const loc = p.LocalizedProperties[0];
    if (!isObj(loc) || typeof loc.ProductTitle !== 'string' || !loc.ProductTitle.trim()) {
      throw new StoreError('parse', 'xbox');
    }
    const sku = Array.isArray(p.DisplaySkuAvailabilities) ? p.DisplaySkuAvailabilities[0] : undefined;
    const av = isObj(sku) && Array.isArray(sku.Availabilities) ? sku.Availabilities[0] : undefined;
    const omd = isObj(av) ? av.OrderManagementData : undefined;
    const price = isObj(omd) && isObj(omd.Price) ? omd.Price : null;
    const value = price?.ListPrice ?? price?.MSRP;
    const images = Array.isArray(loc.Images) ? loc.Images.filter(isObj) : [];
    const img = images.find((i) => i.ImagePurpose === 'Poster' || i.ImagePurpose === 'BoxArt');
    const uri = typeof img?.Uri === 'string' ? img.Uri : undefined;
    return {
      store: 'xbox',
      gameTitle: loc.ProductTitle,
      storeGameId: p.ProductId,
      price: typeof value === 'number' && value > 0 ? value : null,
      regularPrice: typeof price?.MSRP === 'number' && price.MSRP > 0 ? price.MSRP : null,
      currency: typeof price?.CurrencyCode === 'string' ? price.CurrencyCode : 'EUR',
      url: `https://www.xbox.com/${locale.toLowerCase()}/games/store/-/${p.ProductId}`,
      imageUrl: uri ? sizedImage(uri.startsWith('//') ? `https:${uri}` : uri) : undefined,
      fetchedAt: now,
    };
  });
}

/** Variantes de la consulta para el autosuggest (busca por inicio de título): la original, con «the» y, si es larga, sus 2 primeras palabras. */
export function xboxQueryVariants(query: string): string[] {
  const q = query.trim();
  const out = [q];
  if (!/^the\s/i.test(q)) out.push(`the ${q}`);
  const words = q.split(/\s+/);
  if (words.length > 3) out.push(words.slice(0, 2).join(' '));
  return [...new Set(out)];
}

/** Comienzos más cortos para la segunda oportunidad: las dos primeras palabras y la primera (sin contar «the»). */
export function xboxFallbacks(query: string): string[] {
  const words = query.replace(/[™®©]/g, '').trim().split(/[\s:]+/).filter(Boolean);
  const start = /^the$/i.test(words[0] ?? '') ? 2 : 1;
  if (words.length <= start) return [];
  return [...new Set([words.slice(0, start + 1).join(' '), words.slice(0, start).join(' ')])].filter((w) => w.length >= 3);
}

/** Fichas que se piden de una vez. */
const MAX_IDS = 20;

export const xbox: StoreAdapter = {
  id: 'xbox',
  name: 'Xbox',
  async search(query, country = 'ES', signal) {
    const locale = `es-${country}`;
    // El autosuggest de Xbox busca por inicio de título: "witcher" no encuentra "The Witcher".
    // Se prueban variantes de la consulta en paralelo y se unen los resultados sin repetir.
    const ask = (texts: string[]) => Promise.all(
      texts.map((q) =>
        storeFetchJson(
          'xbox',
          `${BASE}/productFamilies/autosuggest?market=${country}&languages=${locale}&query=${encodeURIComponent(q)}&mediaType=games&productFamilyNames=Games`,
          { signal },
        ).then(parseXboxSuggestions),
      ),
    );
    let hits = (await ask(xboxQueryVariants(query))).flat();
    // También distingue signos: «sekiro shadows die twice» no encuentra «Sekiro™: Shadows Die Twice» y «dark souls 3» no encuentra
    // «DARK SOULS™ III». Se repite con el comienzo y se queda lo que de verdad encaja con lo buscado.
    if (!hits.some((x) => matchRank(x.title, query) <= 3)) {
      const more = (await ask(xboxFallbacks(query))).flat().filter((x) => matchRank(x.title, query) <= 4);
      hits = [...hits, ...more];
    }
    const ids = [...new Set([...hits].sort((a, b) => matchRank(a.title, query) - matchRank(b.title, query)).map((x) => x.id))].slice(0, MAX_IDS);
    if (ids.length === 0) return [];
    const data = await storeFetchJson(
      'xbox',
      `${BASE}/products?bigIds=${ids.join(',')}&market=${country}&languages=${locale}&MS-CV=DGU1mcuYo0WMMp+F.1`,
      { signal },
    );
    return parseXboxProducts(data, country);
  },
};
