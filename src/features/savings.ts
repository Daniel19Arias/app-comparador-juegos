import type { GameResult } from '../services/grouping';
import { formatMoney } from './money';

export interface Savings {
  amount: number;
  currency: string;
  /** Con qué se compara: la oferta más cara de otra tienda o el precio habitual de la propia oferta. */
  basis: 'priciest' | 'regular';
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Diferencia mínima entre tiendas para decir que se ahorra (5 %). */
const MIN_GAP = 0.05;

/**
 * Cuánto se ahorra con la mejor oferta, en la MISMA moneda que `best`: sobre el precio habitual de su tienda si está rebajada; si no,
 * frente a la tienda más cara. Sin base fiable, null (no se muestra la línea).
 */
export function savingsAmount(game: GameResult): Savings | null {
  const best = game.best;
  if (!best || best.price == null) return null;
  if (best.regularPrice != null && best.regularPrice > best.price) {
    const amount = round2(best.regularPrice - best.price);
    if (amount / best.regularPrice >= MIN_GAP) return { amount, currency: best.currency, basis: 'regular' };
  }
  const max = Math.max(...game.offers.filter((o) => o.price != null && o.currency === best.currency).map((o) => o.price as number));
  const amount = round2(max - best.price);
  return amount > 0 && amount / max >= MIN_GAP ? { amount, currency: best.currency, basis: 'priciest' } : null;
}

/** Texto de la línea de ahorro o null. */
export function savingsLine(game: GameResult): string | null {
  const sv = savingsAmount(game);
  if (!sv) return null;
  const money = formatMoney(sv.amount, sv.currency);
  return sv.basis === 'priciest' ? `Ahorras ${money} frente a la más cara` : `Ahorras ${money} sobre el precio habitual`;
}
