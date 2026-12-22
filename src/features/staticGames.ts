import tracked from '../../data/tracked-games.json';
import { normalizeTitle } from '../services/grouping';

/**
 * Juegos seguidos (`data/tracked-games.json`) indexados por la clave de la ficha (`/juego/<clave>`).
 * Sirven para prerenderizar una página por juego en la exportación estática y para saber el título desde la clave.
 */
const byKey = new Map<string, string>();
for (const title of (tracked as { games: string[] }).games) {
  const k = normalizeTitle(title);
  if (k && !byKey.has(k)) byKey.set(k, title.trim());
}

/** Claves de todas las fichas que se prerenderizan (orden estable). */
export const trackedKeys = (): string[] => [...byKey.keys()].sort();

/** Todos los juegos con ficha, en el orden de la lista (los más conocidos primero). */
export const allGames = (): { key: string; title: string }[] => [...byKey].map(([key, title]) => ({ key, title }));

/** Título legible de un juego seguido, o null si la clave no está en la lista. */
export const titleForKey = (key: string): string | null => byKey.get(normalizeTitle(key)) ?? null;
