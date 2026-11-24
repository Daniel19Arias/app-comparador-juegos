import type { GameResult } from '../services/grouping';
import { savingsPercent } from './filters';
import { formatMoney } from './money';

export interface Savings {
  amount: number;
  currency: string;
  /** Con qué se compara: la oferta más cara de otra tienda o el precio habitual de la propia oferta. */
  basis: 'priciest' | 'regular';
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Cuánto se ahorra con la mejor oferta. Solo compara importes de la MISMA moneda que `best`.
 * - Varias ofertas: frente a la más cara (con el mismo umbral que el "-X%": 5 %).
 * - Una sola: frente a `regularPrice` si existe y es mayor que el precio.
 * - Si no hay base fiable: null (no se muestra la línea).
 */
export function savingsAmount(game: GameResult): Savings | null {
  const best = game.best;
  if (!best || best.price == null) return null;
  if (savingsPercent(game) != null) {
    const prices = game.offers
      .filter((o) => o.price != null && o.currency === best.currency)
      .map((o) => o.price as number);
    const amount = round2(Math.max(...prices) - best.price);
    if (amount > 0) return { amount, currency: best.currency, basis: 'priciest' };
  }
  // `regularPrice` lo aporta el catálogo; puede no existir todavía en el contrato de Offer.
  const regular = (best as { regularPrice?: number | null }).regularPrice;
  if (typeof regular === 'number' && Number.isFinite(regular) && regular > best.price) {
    const amount = round2(regular - best.price);
    if (amount > 0 && amount / regular >= 0.05) return { amount, currency: best.currency, basis: 'regular' };
  }
  return null;
}

/** Texto de la línea de ahorro o null. */
export function savingsLine(game: GameResult): string | null {
  const sv = savingsAmount(game);
  if (!sv) return null;
  const money = formatMoney(sv.amount, sv.currency);
  return sv.basis === 'priciest' ? `Ahorras ${money} frente a la más cara` : `Ahorras ${money} sobre el precio habitual`;
}
