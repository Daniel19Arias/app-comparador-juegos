import type { GameResult } from './grouping';

// Juegos de la última búsqueda, para abrir su ficha al instante y con las mismas ofertas que se veían en la tarjeta
// (volver a buscar por la clave larga de una edición puede perder tiendas, p. ej. Steam).
const TTL_MS = 10 * 60 * 1000;
const store = new Map<string, { game: GameResult; at: number }>();

export function rememberGames(games: GameResult[], now = Date.now()): void {
  for (const game of games) store.set(game.key, { game, at: now });
  if (store.size > 200) for (const k of [...store.keys()].slice(0, store.size - 200)) store.delete(k);
}

export function recallGame(key: string, now = Date.now()): GameResult | null {
  const e = store.get(key);
  return e && now - e.at < TTL_MS ? e.game : null;
}

export function clearGameStore(): void {
  store.clear();
}
