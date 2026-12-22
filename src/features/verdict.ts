import { formatMoney } from './money';
import { LOW_MIN_DAYS, type HistoryStats } from './priceHistory';

export type VerdictTone = 'buy' | 'ok' | 'wait' | 'unknown';
export interface Verdict { tone: VerdictTone; title: string; text: string }

const daysText = (n: number): string => (n === 0 ? 'hoy' : n === 1 ? 'hace 1 día' : `hace ${n} días`);

/**
 * «¿Merece la pena comprarlo ahora?»: veredicto en una frase a partir del precio vivo, el mínimo del historial (si la moneda coincide) y,
 * sin historial, el descuento sobre el precio normal. Nunca promete: solo compara con lo registrado, y con menos de `LOW_MIN_DAYS` días
 * de seguimiento no aconseja comprar: dice cuánto llevamos mirando. `note`: dato extra cierto (p. ej. cuándo acaban las rebajas).
 */
export function buyVerdict(o: {
  price: number | null;
  currency: string;
  regularPrice: number | null;
  stats: HistoryStats | null;
  historyCurrency: string | null;
  drops: number | null;
  /** Días desde el primer precio registrado. */
  days?: number | null;
  note?: string | null;
}): Verdict | null {
  const v = verdictOf(o);
  return v && o.note ? { ...v, text: `${v.text} ${o.note}` } : v;
}

function verdictOf({ price, currency, regularPrice, stats, historyCurrency, drops, days = null }: Parameters<typeof buyVerdict>[0]): Verdict | null {
  if (price == null) return null;
  if (stats && historyCurrency === currency) {
    const low = formatMoney(stats.lowest, currency);
    const short = days != null && days < LOW_MIN_DAYS ? `Lo seguimos desde ${daysText(days)}: es poco tiempo para saber si bajará más.` : null;
    if (price <= stats.lowest) {
      return short
        ? { tone: 'ok', title: 'Su precio más bajo desde que lo seguimos', text: short }
        : { tone: 'buy', title: 'Buen momento para comprar', text: `Está en el precio más bajo que hemos registrado (${low}).` };
    }
    const above = Math.round(((price - stats.lowest) / stats.lowest) * 100);
    if (above <= 10) return { tone: short ? 'ok' : 'buy', title: 'Cerca de su precio más bajo', text: `Solo un ${above}\u00A0% por encima de su mínimo registrado (${low}).${short ? ` ${short}` : ''}` };
    const less = Math.round(((price - stats.lowest) / price) * 100);
    const times = drops != null && drops >= 2 ? ` Ha bajado ${drops} veces.` : '';
    return { tone: 'wait', title: 'Ha estado más barato', text: `Su mínimo registrado fue ${low}, un ${less}\u00A0% menos que ahora.${times}` };
  }
  const discount = regularPrice != null && regularPrice > price ? Math.round((1 - price / regularPrice) * 100) : null;
  if (discount != null && discount >= 50) return { tone: 'buy', title: 'Gran rebaja', text: `${discount}\u00A0% menos que su precio normal. Aún no hay historial para compararlo.` };
  if (discount != null && discount >= 25) return { tone: 'ok', title: 'Rebaja interesante', text: `${discount}\u00A0% menos que su precio normal. Aún no hay historial para compararlo.` };
  return { tone: 'unknown', title: 'Aún sin datos para valorarlo', text: 'No tenemos historial de este juego todavía. Con «Seguir el precio» empezamos a guardarlo.' };
}
