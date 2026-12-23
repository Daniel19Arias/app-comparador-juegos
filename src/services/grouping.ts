import type { Offer, StoreId } from '../stores/types';

export interface GameResult {
  key: string; // título normalizado
  title: string;
  imageUrl?: string;
  offers: Offer[]; // moneda dominante primero; dentro de cada moneda, precio ascendente (null al final)
  best: Offer | null; // oferta más barata con precio dentro de la moneda dominante
  mixedCurrency: boolean; // hay ofertas con precio en otra moneda
  /** Otras versiones del mismo juego en una tienda que ya está en `offers` (p. ej. la de PS5 si gana la de PS4). Solo con `joinVariants`. */
  variants?: Offer[];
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
/** Un paréntesis final que no cambia el juego: plataformas («(PC)», «(Xbox One y Xbox Series X|S)») o acceso anticipado («(Game Preview)»). */
const PLATFORM_PARENS = new RegExp(`^(?:${PLATFORM_LIST}|windows|pc|xbox|game preview|version preliminar(?: del juego)?)$`);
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

/** ¿Dos claves de favorito, aviso o «Ya lo tengo» son el mismo juego? La clave puede llevar la plataforma según qué tiendas respondieron. */
export const sameGame = (a: string, b: string): boolean => a === b || baseVariantKey(a) === baseVariantKey(b);

const PLATFORM_NAMES: [RegExp, string][] = [
  [/\bps4\b|\bplaystation 4\b/, 'PS4'],
  [/\bps5\b|\bplaystation 5\b/, 'PS5'],
  [/\bxbox one\b/, 'Xbox One'],
  [/\bseries x\b/, 'Xbox Series X|S'],
];

/** Plataformas que el título de la oferta dice con todas las letras: «PS4 y PS5», «Xbox One». null si no las dice. */
export function offerPlatforms(title: string): string | null {
  const t = normalizeTitle(title);
  const names = PLATFORM_NAMES.filter(([re]) => re.test(t)).map(([, name]) => name);
  if (names.length === 0) return null;
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

/** Título sin la coletilla de plataforma, para enseñarlo: «Grand Theft Auto V (Xbox One y Xbox Series X|S)» → «Grand Theft Auto V». */
export function displayTitle(title: string): string {
  const parens = title.match(/^(.+?)\s*[([]([^()[\]]+)[)\]]\s*$/);
  if (parens && PLATFORM_PARENS.test(normalizeTitle(parens[2]))) return parens[1].trim();
  const words = title.trim().split(/\s+/);
  const key = baseVariantKey(title);
  if (!key || key === normalizeTitle(title)) return title.trim();
  // La clave es un principio del título normalizado: se quitan palabras del final hasta que coinciden.
  for (let n = words.length - 1; n > 0; n--) {
    const cut = words.slice(0, n).join(' ').replace(/[\s:–—-]+$/, '');
    if (normalizeTitle(cut) === key) return cut;
  }
  return title.trim();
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
  const base = baseVariantKey(key);
  const variants = games.filter((g) => g.offers.some((o) => baseVariantKey(o.gameTitle) === base));
  if (variants.length > 0) return variants.reduce((a, b) => (b.offers.length > a.offers.length ? b : a));
  const prefixed = games.filter((g) => g.key.startsWith(`${key} `));
  return prefixed.length === 1 ? prefixed[0] : null;
}

/** Coletillas que unas tiendas traducen y otras no; sin esto el mismo juego sale en dos tarjetas. */
const TRANSLATED: [RegExp, string][] = [
  [/\bversion del director\b/, 'director s cut'],
  [/\bremasterizad[oa]\b/, 'remastered'],
  [/\bparte (?=(?:\d|i{1,3})\b)/, 'part '],
  [/\bedicion ((?:digital )?(?:deluxe|premium)|ultimate|gold|complete)\b/, '$1 edition'],
  [/\bedicion completa\b/, 'complete edition'],
  // La firma del autor va delante, detrás o no va, según la tienda.
  [/^(?:sid meier|tom clancy) s /, ''],
  [/ de sid meier$/, ''],
];
const translateTitle = (normalized: string): string => TRANSLATED.reduce((t, [re, to]) => t.replace(re, to), normalized);

export type Edition = 'standard' | 'deluxe' | 'ultimate' | 'complete' | 'goty';

const EDITION_RULES: [Edition, RegExp][] = [
  ['goty', /\b(?:(?:goty|game of the year)(?: edition)?|(?:edicion )?juego del ano)\b/],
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

/**
 * Contenido que no es un juego: packs, mejoras, pases, trajes, temas… Solo con palabras inequívocas y en su sitio (al final o tras
 * un guion o dos puntos): «Minecraft Legends» o «Disco Elysium - The Final Cut» son juegos.
 */
const ADD_ON = [
  /\b(?:dlc|soundtrack|artbook|art book|skins?|costumes?|supporter|cosmetics?|cosmeticos?|atuendos?|vestimenta|pegatinas|music pack|weapon pack|character pack|expansion pack|starter (?:set|kit)|season pass|expansion pass|character pass|access pass|pase de (?:temporada|expansion|personajes))\b/,
  /\b(?:upgrade|mejora)\b(?! your)/,
  /\bpacks?(?: (?:pt)?\d+)?$/,
  /\bpack de\b/,
  /\b(?:theme|kit|job set|items pack \d+)$/,
  /\b(?:demo|fc points|final hours|bundle de ampliacion|redkit|modding tools?|sdk|riot bundle)\b/,
];

/** ¿Es un complemento (pack, mejora, traje…) y no un juego? */
export function isAddOn(title: string): boolean {
  const t = normalizeTitle(title);
  return ADD_ON.some((re) => re.test(t));
}

/** 0 = igual, 1 = empieza por la query, 2 = contiene como palabra, 3 = resto. */
export function relevance(key: string, q: string): number {
  if (!q) return 3;
  if (key === q) return 0;
  if (key.startsWith(`${q} `)) return 1;
  if (` ${key} `.includes(` ${q} `)) return 2;
  return 3;
}

const ROMAN = new Map(['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi'].map((r, i) => [r, String(i + 1)]));
/** Palabras de un título para compararlo con lo escrito: sin tildes ni signos, con las siglas juntas («S.T.A.L.K.E.R.» = «stalker») y los números romanos en cifras («III» = «3»). */
export const matchWords = (text: string): string[] =>
  normalizeTitle(text).replace(/\b[a-z](?: [a-z]\b){2,}/g, (m) => m.replace(/ /g, '')).split(' ').filter(Boolean).map((w) => ROMAN.get(w) ?? w);

const SWITCH_2_EDITION = /\bnintendo switch 2 edition$/;

/** Palabras que no dicen de qué juego se trata. */
const FILLER = new Set(['the', 'of', 'a', 'an', 'and', 'de', 'del', 'la', 'el', 'los', 'las', 'y', 'en', 'to', 'for', 's']);
/** Desde aquí el título ya no contiene todo lo escrito. */
export const MATCH_ALL = 3;

/**
 * Cuánto encaja un título con lo que se busca: 0 = es el mismo, 1 = empieza por ello, 2 = lo contiene seguido, 3 = tiene todas las palabras
 * (a medias o con una errata), 4 = más de la mitad, 5 = no tiene que ver. «spiderman» encaja con «Spider-Man» y «dark souls 3» con «DARK SOULS III».
 */
export function matchRank(title: string, query: string): number {
  const t = matchWords(title);
  const q = matchWords(query);
  if (q.length === 0 || t.length === 0) return 5;
  const [ts, qs] = [t.join(' '), q.join(' ')];
  if (ts === qs) return 0;
  if (ts.startsWith(`${qs} `)) return 1;
  if (` ${ts} `.includes(` ${qs} `)) return 2;
  const [tc, qc] = [t.join(''), q.join('')];
  if (qc.length >= 6 && !/\d$/.test(qc) && tc.includes(qc)) return tc === qc ? 0 : tc.startsWith(qc) ? 1 : 2;
  const real = q.filter((w) => !FILLER.has(w));
  const wanted = real.length > 0 ? real : q;
  const hits = wanted.filter((w) => t.some((x) => x === w || (w.length >= 3 && x.startsWith(w)) || (w.length >= 4 && sameWord(w, x)))).length;
  if (hits === wanted.length) return MATCH_ALL;
  return hits * 2 > wanted.length ? 4 : 5;
}

/** Quita lo que no tiene que ver con lo buscado, siempre que haya algo que sí encaje del todo. */
export function dropUnrelated(games: GameResult[], query: string): GameResult[] {
  const rank = (g: GameResult) => Math.min(...[g.key, ...g.offers.map((o) => o.gameTitle)].map((x) => matchRank(x, query)));
  const ranked = games.map((g) => ({ g, r: rank(g) }));
  return ranked.some((x) => x.r <= MATCH_ALL) ? ranked.filter((x) => x.r < 5).map((x) => x.g) : games;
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

/**
 * Agrupa ofertas (en orden de tienda) por título normalizado y ordena los juegos por relevancia. `joinVariants` (búsqueda y ficha):
 * «FC 26» de Steam y «FC 26 Standard Edition PS4 & PS5» son el mismo juego. La ingesta no lo usa: guarda cada versión.
 */
export function groupOffers(all: Offer[], query: string, { joinVariants = false }: { joinVariants?: boolean } = {}): GameResult[] {
  const groups = new Map<string, Offer[]>();
  for (const o of all) {
    const norm = joinVariants ? translateTitle(baseVariantKey(o.gameTitle)) : normalizeTitle(o.gameTitle);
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
    const title = offers[0].gameTitle;
    const variants = joinVariants ? list.filter((o) => o.price != null && !deduped.includes(o) && deduped.some((d) => d.store === o.store && normalizeTitle(d.gameTitle) !== normalizeTitle(o.gameTitle))) : [];
    return {
      key,
      title: joinVariants ? displayTitle(list.find((o) => normalizeTitle(o.gameTitle) === key)?.gameTitle ?? title) : title,
      imageUrl: offers.find((o) => o.imageUrl)?.imageUrl,
      offers,
      ...(variants.length > 0 && { variants: variants.sort(byPrice) }),
      best: offers.find((o) => o.price != null && inDom(o)) ?? null,
      mixedCurrency: offers.some((o) => o.price != null && !inDom(o)),
    };
  });

  // La búsqueda entiende números romanos, erratas y palabras sueltas; la ingesta conserva la comparación literal.
  const q = normalizeTitle(query);
  const rankOf = joinVariants ? new Map(games.map((g) => [g.key, Math.min(...[g.key, g.title, translateTitle(g.key)].map((t) => matchRank(t, query)))])) : null;
  const rank = (g: GameResult) => rankOf?.get(g.key) ?? relevance(g.key, q);
  const notGame = (title: string) => isExtra(title) || (joinVariants && isAddOn(title));
  games.sort((a, b) => {
    const ex = Number(notGame(a.title)) - Number(notGame(b.title));
    if (ex) return ex;
    const rel = rank(a) - rank(b);
    if (rel) return rel;
    // «… – Nintendo Switch 2 Edition» suele ser la mejora de pago del juego, no el juego: detrás de él.
    const upgrade = joinVariants ? Number(SWITCH_2_EDITION.test(a.key)) - Number(SWITCH_2_EDITION.test(b.key)) : 0;
    if (upgrade) return upgrade;
    const stores = new Set(b.offers.map((o) => o.store)).size - new Set(a.offers.map((o) => o.store)).size;
    if (stores) return stores;
    if (joinVariants) return 0; // empate: el orden en que lo da su tienda, que pone antes lo más relevante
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
