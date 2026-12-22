import { baseVariantKey, normalizeTitle } from '../services/grouping';

/**
 * Qué ofertas son EL MISMO JUEGO aunque el título cambie de plataforma o de edición. Solo para listados de ofertas:
 * la búsqueda y la ficha siguen separando ediciones (`splitEdition`), porque allí se compara el precio de cada una.
 *
 * Ante la duda no se junta: es peor mezclar dos juegos que repetir uno. Por eso toda unión exige que las dos claves
 * coincidan, es decir, que el juego base (u otra edición suya) esté también en la lista.
 */

/** Ediciones que contienen el juego completo. «gold», «premium» y «complete» exigen «edition» («Gold Rush» es un juego). */
const KNOWN_EDITION =
  /\s(?:(?:digital |super )?(?:deluxe|ultimate)(?: edition)?|(?:digital )?(?:premium|gold|complete) edition|(?:goty|game of the year)(?: edition)?)$/;

/** «… Edición Deluxe», «… Edición Vice City»: en español el nombre va detrás, así que el corte es exacto. */
const SPANISH_EDITION = /\sedicion(?: [a-z0-9]+){1,4}$/;

/** No es el juego (DLC, pack, mejora) o puede ser otro producto (remake, remasterización, versión VR o de Switch 2). */
const NOT_AN_EDITION =
  /\b(?:bundle|pack|paquete|lote|collection|coleccion|dlc|pass|pase|expansion|upgrade|mejora|extras?|soundtrack|artbook|definitive|definitiva|enhanced|mejorada|anniversary|aniversario|special|especial|legendary|legendaria|classic|clasica|remaster(?:ed)?|remasterizad[ao]|redux|hd|vr|switch)\b/;

/** Títulos cuyo final parece una edición pero son un juego propio. */
const OWN_GAME = new Set(['le mans ultimate', 'gears of war ultimate edition']);

/** Número o romano al principio del nombre: es una secuela («II Royal Edition»), no una edición. */
const SEQUEL = /^(?:\d+|[ivx]+)\b/;

/** Clave de la ficha: el título sin plataforma ni «Standard Edition». La edición se conserva. */
export function dealFichaKey(title: string): string {
  return baseVariantKey(title);
}

/** Clave del juego mirando solo el título: sin plataforma y sin las ediciones conocidas. */
export function dealGameKey(title: string): string {
  const key = dealFichaKey(title);
  if (OWN_GAME.has(key)) return key;
  // Primero la española: en «Edición Deluxe» la otra regla solo quitaría «Deluxe».
  for (const re of [SPANISH_EDITION, KNOWN_EDITION]) {
    const m = key.match(re);
    if (m?.index && !NOT_AN_EDITION.test(m[0])) return key.slice(0, m.index).trim();
  }
  return key;
}

/** Juego base y nombre de una edición con nombre propio («RoboCop - Alex Murphy Edition»); null si no lo parece. */
function namedEdition(title: string, key: string): { base: string; name: string } | null {
  if (!key.endsWith(' edition')) return null;
  // Con guion el corte es exacto. Sin él solo se acepta una palabra: con dos, «Far Cry Primal Apex Edition» sería «Far Cry».
  const dash = title.match(/^(.+)\s[-–—]\s([^-–—]+)$/);
  const name = dash ? normalizeTitle(dash[2]) : key.split(' ').slice(-2).join(' ');
  const base = dash ? dealGameKey(dash[1]) : key.slice(0, -name.length).trim();
  if (!base || name.split(' ').length > 5 || NOT_AN_EDITION.test(name) || SEQUEL.test(name)) return null;
  return { base, name };
}

/**
 * Función título → clave del juego para una lista concreta. Las ediciones con nombre propio solo se unen si el juego
 * base está en la lista; si no, conservan su clave.
 */
export function gameKeyer(titles: Iterable<string>): (title: string) => string {
  const keys = new Map<string, string>();
  for (const t of titles) keys.set(t, dealGameKey(t));
  const known = new Set(keys.values());
  for (const [title, key] of keys) {
    const named = namedEdition(title, key);
    if (named && named.base !== key && known.has(named.base)) keys.set(title, named.base);
  }
  return (title) => keys.get(title) ?? dealGameKey(title);
}
