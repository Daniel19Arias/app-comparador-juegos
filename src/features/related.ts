import { normalizeTitle } from '../services/grouping';
import { allGames } from './staticGames';

export interface GameLink { key: string; title: string }

/** Primera palabra con peso del título: la saga («The Witcher 3» → «witcher»). */
const saga = (key: string): string | null => key.split(' ').find((w) => w.length > 3 && !['the', 'with', 'from', 'of'].includes(w)) ?? null;

/**
 * Otros juegos que enlazar desde una ficha: primero los de su saga y después los siguientes de la lista, en círculo, para que ninguna
 * ficha se quede sin enlaces. Siempre los mismos para el mismo juego (van en el HTML guardado).
 */
export function relatedGames(key: string, count: number, list: GameLink[] = allGames()): GameLink[] {
  const k = normalizeTitle(key);
  const name = saga(k);
  const same = name ? list.filter((g) => g.key !== k && saga(g.key) === name).slice(0, Math.floor(count / 2)) : [];
  const at = Math.max(0, list.findIndex((g) => g.key === k));
  const out = [...same];
  for (let i = 1; i <= list.length && out.length < count; i++) {
    const g = list[(at + i) % list.length];
    if (g.key !== k && !out.some((x) => x.key === g.key)) out.push(g);
  }
  return out;
}
