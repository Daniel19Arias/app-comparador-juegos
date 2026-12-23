import { storeFetchJson } from '../lib/http';
import { StoreError } from './errors';
import { isSuspectNintendoDiscount, trustedNintendoRegular } from './nintendoGuard';
import type { StoreAdapter, Offer } from './types';

// Sin API oficial: buscador Solr público que usa la web europea de Nintendo (`searching.nintendo-europe.com`).
// Formato verificado con la red real (dic 2026), pero NO es un feed oficial: puede cambiar sin aviso
// (el monitor «Stores health» lo detecta). Es el catálogo europeo en EUR y no admite país: solo se consulta
// para los países de SUPPORTED; en el resto el adaptador devuelve [] sin hacer la petición.
const ENDPOINT = 'https://searching.nintendo-europe.com/es/select';
const FIELDS = 'title,price_regular_f,price_lowest_f,price_discount_percentage_f,price_has_discount_b,nsuid_txt,url,system_names_txt,image_url_sq_s,image_url';
const ROWS = 60; // muchas filas no se venden (ediciones físicas y juegos de consolas anteriores) y se saltan
const MAX_OFFERS = 24;
const SUPPORTED = new Set(['ES']);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const positive = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);

/** Un documento del buscador -> oferta; null si no tiene título, precio (> 0) o ficha, y se salta. */
function parseNintendoDoc(d: unknown, now: string): Offer | null {
  if (!isObj(d) || typeof d.title !== 'string' || !d.title.trim()) return null;
  // `price_lowest_f` = precio actual; -1 o ausente = no se vende (juegos antiguos o físicos). El feed no marca
  // los gratuitos: 0 lo comparten los free-to-play y los paquetes de mejora (p. ej. «Nintendo Switch 2 Edition»),
  // así que todo lo que no tiene precio positivo se salta.
  const price = positive(d.price_lowest_f);
  if (price === null) return null;
  const regular = positive(d.price_regular_f);
  if (isSuspectNintendoDiscount(price, regular)) return null; // descuento inverosímil: el feed no es fiable
  const announced = typeof d.price_discount_percentage_f === 'number' ? d.price_discount_percentage_f : null;
  const path = typeof d.url === 'string' && d.url.startsWith('/') ? d.url : null;
  const nsuid = Array.isArray(d.nsuid_txt) && typeof d.nsuid_txt[0] === 'string' ? d.nsuid_txt[0] : null;
  if (!path) return null; // sin ficha a la que enlazar
  const image = typeof d.image_url_sq_s === 'string' ? d.image_url_sq_s : typeof d.image_url === 'string' ? d.image_url : undefined;
  return {
    store: 'nintendo',
    gameTitle: d.title.trim(),
    storeGameId: nsuid ?? path,
    price,
    regularPrice: trustedNintendoRegular(price, regular, d.price_has_discount_b === true, announced),
    currency: 'EUR',
    url: `https://www.nintendo.com${path}`,
    imageUrl: image && /^https:\/\//i.test(image) ? image : undefined,
    fetchedAt: now,
  };
}

/** Convierte la respuesta Solr en ofertas. Lanza StoreError('parse') si falta `response.docs`. */
export function parseNintendo(json: unknown, now = new Date().toISOString()): Offer[] {
  if (!isObj(json) || !isObj(json.response) || !Array.isArray(json.response.docs)) throw new StoreError('parse', 'nintendo');
  const offers: Offer[] = [];
  for (const d of json.response.docs) {
    const o = parseNintendoDoc(d, now);
    if (o) offers.push(o);
    if (offers.length >= MAX_OFFERS) break;
  }
  return offers;
}

export const nintendo: StoreAdapter = {
  id: 'nintendo',
  name: 'Nintendo eShop',
  async search(query, country = 'ES', signal) {
    if (!SUPPORTED.has(country)) return [];
    // `fq=type:GAME` deja fuera DLC, noticias y artículos del buscador.
    const url = `${ENDPOINT}?q=${encodeURIComponent(query)}&fq=type%3AGAME&rows=${ROWS}&wt=json&fl=${FIELDS}`;
    return parseNintendo(await storeFetchJson('nintendo', url, { signal }));
  },
};
