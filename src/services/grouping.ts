import type { Offer, StoreId } from '../stores/types';

export interface GameResult {
  key: string; // título normalizado
  title: string;
  imageUrl?: string;
  offers: Offer[]; // moneda dominante primero; dentro de cada moneda, precio ascendente (null al final)
  best: Offer | null; // oferta más barata con precio dentro de la moneda dominante
  mixedCurrency: boolean; // hay ofertas con precio en otra moneda
}

export function normalizeTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export const byPrice = (a: Offer, b: Offer) => (a.price ?? Infinity) - (b.price ?? Infinity);

const EXTRA_RE =
  /\b(soundtrack|ost|artbook|art book|dlc|season pass|expansion pass|cosmetic|cosmetics|cosmeticos)\b/;

/** Heurística: banda sonora / DLC / complemento. */
export const isExtra = (title: string): boolean => EXTRA_RE.test(normalizeTitle(title));

/** 0 = igual, 1 = empieza por la query, 2 = contiene como palabra, 3 = resto. */
export function relevance(key: string, q: string): number {
  if (!q) return 3;
  if (key === q) return 0;
  if (key.startsWith(`${q} `)) return 1;
  if (` ${key} `.includes(` ${q} `)) return 2;
  return 3;
}

/** Una sola oferta por tienda (la más barata con precio); conserva el orden de entrada. */
export function dedupeByStore(list: Offer[]): Offer[] {
  const cheapest = new Map<StoreId, Offer>();
  for (const o of [...list].sort(byPrice)) if (!cheapest.has(o.store)) cheapest.set(o.store, o);
  return list.filter((o) => cheapest.get(o.store) === o);
}

/** Moneda con más ofertas con precio; empate -> la primera según el orden de entrada. */
export function dominantCurrency(offers: Offer[]): string | null {
  const counts = new Map<string, number>();
  for (const o of offers) if (o.price != null) counts.set(o.currency, (counts.get(o.currency) ?? 0) + 1);
  let best: string | null = null;
  let max = 0;
  for (const [cur, n] of counts) {
    if (n > max) { best = cur; max = n; }
  }
  return best;
}

/** Agrupa ofertas (en orden de tienda) por título normalizado y ordena los juegos por relevancia. */
export function groupOffers(all: Offer[], query: string): GameResult[] {
  const groups = new Map<string, Offer[]>();
  for (const o of all) {
    const key = normalizeTitle(o.gameTitle);
    if (!key) continue;
    const list = groups.get(key);
    if (list) list.push(o);
    else groups.set(key, [o]);
  }

  const games: GameResult[] = [...groups.entries()].map(([key, list]) => {
    const deduped = dedupeByStore(list);
    const dom = dominantCurrency(deduped);
    const inDom = (o: Offer) => o.currency === dom;
    const offers = [
      ...deduped.filter(inDom).sort(byPrice),
      ...deduped.filter((o) => !inDom(o)).sort(byPrice),
    ];
    return {
      key,
      title: offers[0].gameTitle,
      imageUrl: offers.find((o) => o.imageUrl)?.imageUrl,
      offers,
      best: offers.find((o) => o.price != null && inDom(o)) ?? null,
      mixedCurrency: offers.some((o) => o.price != null && !inDom(o)),
    };
  });

  const q = normalizeTitle(query);
  games.sort((a, b) => {
    const ex = Number(isExtra(a.title)) - Number(isExtra(b.title));
    if (ex) return ex;
    const rel = relevance(a.key, q) - relevance(b.key, q);
    if (rel) return rel;
    const stores = new Set(b.offers.map((o) => o.store)).size - new Set(a.offers.map((o) => o.store)).size;
    if (stores) return stores;
    return (a.best?.price ?? Infinity) - (b.best?.price ?? Infinity);
  });
  return games;
}
