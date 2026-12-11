import type { GameResult } from '../services/grouping';

/** Cuánto más barata es la mejor oferta que la siguiente tienda distinta (misma moneda); null si no hay con qué comparar. */
export function gapToNext(game: Pick<GameResult, 'best' | 'offers'>): { amount: number; currency: string; store: string } | null {
  const best = game.best;
  if (!best || best.price == null) return null;
  const next = game.offers.find((o) => o.store !== best.store && o.price != null && o.currency === best.currency && (o.price as number) > (best.price as number));
  if (!next) return null;
  return { amount: Math.round(((next.price as number) - (best.price as number)) * 100) / 100, currency: best.currency, store: next.store };
}
