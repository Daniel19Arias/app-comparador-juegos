import type { StoreFailure } from './compare';
import type { GameResult } from './grouping';

// Juegos de la última búsqueda, para abrir su ficha al instante y con las mismas ofertas que se veían en la tarjeta
// (volver a buscar por la clave larga de una edición puede perder tiendas, p. ej. Steam).
const TTL_MS = 10 * 60 * 1000;

interface Remembered {
  game: GameResult;
  /** Tiendas que no respondieron en esa búsqueda. */
  failed: StoreFailure[];
  /** La búsqueda había terminado: si no, pueden faltar tiendas. */
  complete: boolean;
  /** País de los precios: con otro país no sirve. */
  country?: string;
}

const store = new Map<string, Remembered & { at: number }>();

export function rememberGames(games: GameResult[], now = Date.now(), { failed = [], complete = true, country }: { failed?: StoreFailure[]; complete?: boolean; country?: string } = {}): void {
  for (const game of games) store.set(game.key, { game, failed, complete, country, at: now });
  if (store.size > 200) for (const k of [...store.keys()].slice(0, store.size - 200)) store.delete(k);
}

export function recallSearch(key: string, now = Date.now()): Remembered | null {
  const e = store.get(key);
  return e && now - e.at < TTL_MS ? e : null;
}

export const recallGame = (key: string, now = Date.now()): GameResult | null => recallSearch(key, now)?.game ?? null;

export function clearGameStore(): void {
  store.clear();
}
