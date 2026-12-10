import { normalizeTitle } from '../services/grouping';
import { MAX_FAVORITES, type Favorite } from './favorites';

export const MAX_PASTED = MAX_FAVORITES;

/** Quita viñetas y numeración al inicio de una línea («1. Hades», «- Hades», «• Hades»). */
const stripBullet = (line: string): string => line.replace(/^\s*(?:[-•*·]+|\d{1,3}[.)])\s+/, '').trim();

/**
 * Títulos de una lista pegada (Epic, GOG, notas…): uno por línea o separados por «;». Conserva el texto original,
 * quita viñetas, descarta líneas vacías o demasiado largas y duplicados (por título normalizado).
 */
export function parsePastedTitles(text: string, max = MAX_PASTED): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/[\n;]+/)) {
    const t = stripBullet(raw);
    const k = normalizeTitle(t);
    if (!t || !k || t.length > 80 || seen.has(k)) continue;
    seen.add(k);
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

/** Favoritos a partir de títulos (la ficha se abre buscando por esa clave; la portada se rellena al verla). */
export const favoritesFromTitles = (titles: string[]): Favorite[] => titles.map((title) => ({ key: normalizeTitle(title), title }));
