import { formatMoney } from './money';
import type { HistoryStats } from './priceHistory';

export type VerdictTone = 'buy' | 'ok' | 'wait' | 'unknown';
export interface Verdict { tone: VerdictTone; title: string; text: string }

/**
 * «¿Merece la pena comprarlo ahora?»: veredicto en una frase a partir del precio vivo, el mínimo del historial
 * (si la moneda coincide) y, sin historial, el descuento sobre el precio normal. Nunca promete: solo compara con lo registrado.
 */
export function buyVerdict(o: {
  price: number | null;
  currency: string;
  regularPrice: number | null;
  stats: HistoryStats | null;
  historyCurrency: string | null;
  drops: number | null;
}): Verdict | null {
  const { price, currency, regularPrice, stats, historyCurrency, drops } = o;
  if (price == null) return null;
  if (stats && historyCurrency === currency) {
    const low = formatMoney(stats.lowest, currency);
    if (price <= stats.lowest) return { tone: 'buy', title: 'Buen momento para comprar', text: `Está en el precio más bajo que hemos registrado (${low}).` };
    const above = Math.round(((price - stats.lowest) / stats.lowest) * 100);
    if (above <= 10) return { tone: 'buy', title: 'Muy buen precio', text: `Solo un ${above} % por encima de su mínimo registrado (${low}).` };
    const less = Math.round(((price - stats.lowest) / price) * 100);
    const times = drops != null && drops >= 2 ? ` Ha bajado ${drops} veces.` : '';
    return { tone: 'wait', title: 'Quizá merezca esperar', text: `Su mínimo registrado fue ${low}, un ${less} % menos que ahora.${times}` };
  }
  const discount = regularPrice != null && regularPrice > price ? Math.round((1 - price / regularPrice) * 100) : null;
  if (discount != null && discount >= 50) return { tone: 'buy', title: 'Gran rebaja', text: `${discount} % menos que su precio normal. Aún no hay historial para compararlo.` };
  if (discount != null && discount >= 25) return { tone: 'ok', title: 'Rebaja interesante', text: `${discount} % menos que su precio normal. Aún no hay historial para compararlo.` };
  return { tone: 'unknown', title: 'Aún sin datos para valorarlo', text: 'No hay historial de este juego todavía. Con «Seguir el precio» empezamos a guardarlo.' };
}
