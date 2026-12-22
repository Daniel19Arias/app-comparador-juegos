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

const PLATFORM = '(?:xbox one|(?:xbox )?series x(?: s)?|ps4|ps5|playstation [45])';
const PLATFORM_LIST = `${PLATFORM}(?: (?:(?:y|and|e) )?${PLATFORM})*`;
/** «… para Xbox One y Xbox Series X|S», «… PS4 & PS5», «… for Windows», «… Next Gen Edition» al final (normalizado). */
const PLATFORM_SUFFIX = new RegExp(`\\s(?:(?:(?:para|for) )?${PLATFORM_LIST}|(?:para|for) (?:windows|pc|xbox)|next gen(?: edition)?)$`);
/** Un paréntesis final que solo nombra plataformas: «(PC)», «(Windows)», «(Xbox One y Xbox Series X|S)». */
const PLATFORM_PARENS = new RegExp(`^(?:${PLATFORM_LIST}|windows|pc|xbox)$`);
/** La edición normal, dicha con todas las letras. */
const STANDARD_SUFFIX = /\s(?:standard edition|digital edition|edicion estandar|edicion digital|version digital)$/;

/**
 * Título normalizado sin la coletilla de plataforma ni «Standard Edition»: «Battlefield™ 2042 para Xbox One» →
 * «battlefield 2042». La edición de verdad (Deluxe, GOTY…) y los años («Resident Evil 4 (2005)») se conservan.
 */
export function baseVariantKey(title: string): string {
  const parens = title.match(/^(.+?)\s*[([]([^()[\]]+)[)\]]\s*$/);
  let key = normalizeTitle(parens && PLATFORM_PARENS.test(normalizeTitle(parens[2])) ? parens[1] : title);
  for (let prev = ''; prev !== key; ) {
    prev = key;
    key = key.replace(PLATFORM_SUFFIX, '').replace(STANDARD_SUFFIX, '').trim() || prev;
  }
  return key;
}

/**
 * Ficha de un juego por clave. Las ofertas del inicio llevan el título de UNA tienda («Red Dead Redemption 2: Edición
 * Definitiva» de PlayStation), pero al buscar ese título las ediciones equivalentes se unen bajo otra clave
 * («… ultimate edition»). Orden: clave exacta; el grupo con una oferta cuyo título normalizado es la clave;
 * el único grupo que empieza por la clave. null si no hay un candidato claro.
 */
export function findGameForKey<G extends { key: string; offers: { gameTitle: string }[] }>(games: G[], key: string): G | null {
  const exact = games.find((g) => g.key === key);
  if (exact) return exact;
  const byOffer = games.find((g) => g.offers.some((o) => normalizeTitle(o.gameTitle) === key));
  if (byOffer) return byOffer;
  // Los enlaces de las ofertas no llevan la plataforma («… para Xbox One»): el grupo con más tiendas que solo añade eso.
  const variants = games.filter((g) => g.offers.some((o) => baseVariantKey(o.gameTitle) === key));
  if (variants.length > 0) return variants.reduce((a, b) => (b.offers.length > a.offers.length ? b : a));
  const prefixed = games.filter((g) => g.key.startsWith(`${key} `));
  return prefixed.length === 1 ? prefixed[0] : null;
}

export type Edition = 'standard' | 'deluxe' | 'ultimate' | 'complete' | 'goty';

const EDITION_RULES: [Edition, RegExp][] = [
  ['goty', /\b(goty|game of the year)( edition)?\b/],
  ['ultimate', /\bultimate( edition| bundle)?\b/],
  ['deluxe', /\b(digital )?(deluxe|premium)( edition)?\b/],
  ['complete', /\b(complete|gold|definitive)( edition| collection)?\b/],
];

/**
 * Separa título base y edición ("x digital deluxe edition" y "x deluxe" -> base "x", edición deluxe).
 * Ediciones distintas NO se unen: sus precios no son comparables.
 */
export function splitEdition(normalized: string): { base: string; edition: Edition } {
  for (const [edition, re] of EDITION_RULES) {
    if (re.test(normalized)) {
      const base = normalized.replace(re, ' ').replace(/\s+/g, ' ').trim();
      if (base) return { base, edition };
    }
  }
  return { base: normalized, edition: 'standard' };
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

/**
 * PlayStation llama «Edición Definitiva» (en español) a lo que otras tiendas llaman «Ultimate Edition» (p. ej. RDR2).
 * Se une solo si el grupo es únicamente de PlayStation y el mismo juego tiene una Ultimate en otra tienda sin PlayStation:
 * en otros juegos «Definitive Edition» es otra edición y no se toca.
 */
function mergePlayStationUltimate(groups: Map<string, Offer[]>): void {
  for (const [gk, list] of [...groups]) {
    if (!list.every((o) => o.store === 'playstation')) continue;
    const m = normalizeTitle(list[0].gameTitle).match(/^(.*?) (?:edicion definitiva|definitive edition)$/);
    if (!m || !m[1]) continue;
    const target = groups.get(`${splitEdition(m[1]).base}|ultimate`);
    if (!target || target.some((o) => o.store === 'playstation')) continue;
    target.push(...list);
    groups.delete(gk);
  }
}

/** Agrupa ofertas (en orden de tienda) por título normalizado y ordena los juegos por relevancia. */
export function groupOffers(all: Offer[], query: string): GameResult[] {
  const groups = new Map<string, Offer[]>();
  for (const o of all) {
    const norm = normalizeTitle(o.gameTitle);
    if (!norm) continue;
    const { base, edition } = splitEdition(norm);
    const gk = `${base}|${edition}`;
    const list = groups.get(gk);
    if (list) list.push(o);
    else groups.set(gk, [o]);
  }

  mergePlayStationUltimate(groups);

  const games: GameResult[] = [...groups.values()].map((list) => {
    // Clave estable (favoritos y rutas): el título normalizado más corto del grupo.
    const key = list.map((o) => normalizeTitle(o.gameTitle)).sort((a, b) => a.length - b.length || a.localeCompare(b))[0];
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

/** ¿Dos palabras iguales o con una sola letra de diferencia («read» ~ «red»)? Solo para palabras de 3+ letras. */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 3 || b.length < 3 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  return s.slice(i) === l.slice(i + 1);
}

/** Título de las ofertas que más se parece a lo escrito (tolera una errata por palabra); null si ninguno se parece. */
export function closestTitle(offers: Offer[], query: string): string | null {
  const qw = normalizeTitle(query).split(' ').filter(Boolean);
  if (qw.length === 0) return null;
  let best: { title: string; score: number } | null = null;
  for (const o of offers) {
    if (isExtra(o.gameTitle)) continue;
    const tw = normalizeTitle(o.gameTitle).split(' ').filter(Boolean);
    if (tw.length === 0) continue;
    const hits = qw.filter((w) => tw.some((x) => sameWord(w, x))).length;
    const score = hits / Math.max(qw.length, tw.length);
    if (score > (best?.score ?? 0) || (best && score === best.score && o.gameTitle.length < best.title.length)) best = { title: o.gameTitle, score };
  }
  return best && best.score >= 0.6 ? best.title : null;
}
